REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.user_roles FROM anon, authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
REVOKE INSERT ON public.cq_submissions FROM anon, authenticated;
GRANT INSERT (user_id, subject, file_paths) ON public.cq_submissions TO authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $function$
  SELECT COALESCE(_user_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = (SELECT auth.uid()) AND role = _role), false);
$function$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.check_practice_answer(_question_id uuid, _picked integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $function$
DECLARE v_correct integer; v_explanation text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF _question_id IS NULL OR _picked IS NULL OR _picked < 0 OR _picked > 3 THEN
    RAISE EXCEPTION 'Invalid question or option';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.live_exam_questions leq JOIN public.live_exams e ON e.id = leq.exam_id
    WHERE leq.question_id = _question_id AND e.status = 'published'
      AND (now() <= e.ends_at OR EXISTS (SELECT 1 FROM public.live_exam_attempts a WHERE a.exam_id = e.id AND a.submitted_at IS NULL))
  ) THEN
    RAISE EXCEPTION 'Answer feedback is unavailable for a question assigned to a live exam';
  END IF;
  SELECT a.correct, q.explanation INTO v_correct, v_explanation
  FROM public.mcq_answers a JOIN public.mcq_questions q ON q.id = a.question_id
  WHERE a.question_id = _question_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Question answer unavailable'; END IF;
  RETURN jsonb_build_object('correct', v_correct, 'is_correct', v_correct = _picked, 'explanation', COALESCE(v_explanation, ''));
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.check_practice_answer(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_practice_answer(uuid, integer) TO authenticated, service_role;

DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated
USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));

ALTER TABLE public.live_exam_attempts ADD COLUMN IF NOT EXISTS answers jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE OR REPLACE FUNCTION public.save_live_exam_answers(_attempt_id uuid, _answers jsonb)
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $function$
DECLARE v_uid uuid := auth.uid(); v_attempt public.live_exam_attempts%rowtype; v_item record; v_question_id uuid; v_saved jsonb := '{}'::jsonb;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF _answers IS NULL OR jsonb_typeof(_answers) <> 'object' THEN RAISE EXCEPTION 'Answers must be a JSON object'; END IF;
  SELECT * INTO v_attempt FROM public.live_exam_attempts WHERE id = _attempt_id AND user_id = v_uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Exam attempt not found'; END IF;
  IF v_attempt.submitted_at IS NOT NULL THEN RAISE EXCEPTION 'Exam already submitted'; END IF;
  FOR v_item IN SELECT key, value FROM jsonb_each(_answers) LOOP
    BEGIN v_question_id := v_item.key::uuid;
    EXCEPTION WHEN invalid_text_representation THEN RAISE EXCEPTION 'Invalid question identifier'; END;
    IF NOT EXISTS (SELECT 1 FROM public.live_exam_questions WHERE exam_id = v_attempt.exam_id AND question_id = v_question_id) THEN
      RAISE EXCEPTION 'Answer contains a question outside this exam';
    END IF;
    IF jsonb_typeof(v_item.value) <> 'number' OR (v_item.value #>> '{}') !~ '^[0-3]$' THEN RAISE EXCEPTION 'Invalid answer option'; END IF;
    v_saved := v_saved || jsonb_build_object(v_question_id::text, (v_item.value #>> '{}')::integer);
  END LOOP;
  UPDATE public.live_exam_attempts SET answers = v_saved WHERE id = _attempt_id;
  RETURN now();
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.save_live_exam_answers(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_live_exam_answers(uuid, jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.start_live_exam(_exam_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $function$
DECLARE v_uid uuid := auth.uid(); v_exam public.live_exams%rowtype; v_attempt public.live_exam_attempts%rowtype; v_paper jsonb;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_exam FROM public.live_exams WHERE id = _exam_id AND status = 'published';
  IF NOT FOUND THEN RAISE EXCEPTION 'Exam is not available'; END IF;
  SELECT * INTO v_attempt FROM public.live_exam_attempts WHERE exam_id = _exam_id AND user_id = v_uid;
  IF NOT FOUND THEN
    IF now() < v_exam.starts_at OR now() > v_exam.ends_at THEN RAISE EXCEPTION 'Exam is outside its scheduled time'; END IF;
    INSERT INTO public.live_exam_attempts(exam_id, user_id) VALUES (_exam_id, v_uid) ON CONFLICT (exam_id, user_id) DO NOTHING;
    SELECT * INTO v_attempt FROM public.live_exam_attempts WHERE exam_id = _exam_id AND user_id = v_uid;
  END IF;
  IF v_attempt.submitted_at IS NOT NULL THEN RAISE EXCEPTION 'You have already submitted this exam'; END IF;
  IF now() > LEAST(v_attempt.started_at + make_interval(mins => v_exam.duration_minutes), v_exam.ends_at) + interval '5 seconds' THEN
    RAISE EXCEPTION 'Your exam time has expired';
  END IF;
  SELECT COALESCE(jsonb_agg(jsonb_build_object('id', q.id, 'question', q.question, 'options', to_jsonb(q.options), 'position', leq.position, 'points', leq.points)
    ORDER BY md5(q.id::text || v_uid::text)), '[]'::jsonb)
  INTO v_paper FROM public.live_exam_questions leq JOIN public.mcq_questions q ON q.id = leq.question_id WHERE leq.exam_id = _exam_id;
  IF jsonb_array_length(v_paper) = 0 THEN RAISE EXCEPTION 'This exam has no questions'; END IF;
  RETURN jsonb_build_object('attempt_id', v_attempt.id, 'exam_id', v_exam.id, 'title', v_exam.title,
    'duration_minutes', v_exam.duration_minutes, 'negative_mark', v_exam.negative_mark, 'started_at', v_attempt.started_at,
    'server_time', now(), 'deadline_at', LEAST(v_attempt.started_at + make_interval(mins => v_exam.duration_minutes), v_exam.ends_at),
    'saved_answers', COALESCE(v_attempt.answers, '{}'::jsonb), 'questions', v_paper);
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.start_live_exam(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_live_exam(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.submit_live_exam(_attempt_id uuid, _answers jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $function$
DECLARE v_uid uuid := auth.uid(); v_attempt public.live_exam_attempts%rowtype; v_exam public.live_exams%rowtype;
  v_correct integer := 0; v_wrong integer := 0; v_skip integer := 0; v_total numeric := 0; v_score numeric := 0;
  v_details jsonb := '[]'::jsonb; v_item record; v_question_id uuid; v_validated jsonb := '{}'::jsonb; v_pick integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF _answers IS NULL OR jsonb_typeof(_answers) <> 'object' THEN RAISE EXCEPTION 'Answers must be a JSON object'; END IF;
  SELECT * INTO v_attempt FROM public.live_exam_attempts WHERE id = _attempt_id AND user_id = v_uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Exam attempt not found'; END IF;
  IF v_attempt.submitted_at IS NOT NULL THEN RETURN _attempt_id; END IF;
  SELECT * INTO v_exam FROM public.live_exams WHERE id = v_attempt.exam_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Live exam not found'; END IF;
  FOR v_item IN SELECT key, value FROM jsonb_each(_answers) LOOP
    BEGIN v_question_id := v_item.key::uuid;
    EXCEPTION WHEN invalid_text_representation THEN RAISE EXCEPTION 'Invalid question identifier'; END;
    IF NOT EXISTS (SELECT 1 FROM public.live_exam_questions WHERE exam_id = v_attempt.exam_id AND question_id = v_question_id) THEN
      RAISE EXCEPTION 'Answer contains a question outside this exam';
    END IF;
    IF jsonb_typeof(v_item.value) <> 'number' OR (v_item.value #>> '{}') !~ '^[0-3]$' THEN RAISE EXCEPTION 'Invalid answer option'; END IF;
    v_validated := v_validated || jsonb_build_object(v_question_id::text, (v_item.value #>> '{}')::integer);
  END LOOP;
  v_validated := COALESCE(v_attempt.answers, '{}'::jsonb) || v_validated;
  IF now() > LEAST(v_attempt.started_at + make_interval(mins => v_exam.duration_minutes), v_exam.ends_at) + interval '5 seconds' THEN
    v_validated := '{}'::jsonb;
  END IF;
  FOR v_item IN
    SELECT q.id, q.question, q.options, a.correct, leq.points
    FROM public.live_exam_questions leq JOIN public.mcq_questions q ON q.id = leq.question_id JOIN public.mcq_answers a ON a.question_id = q.id
    WHERE leq.exam_id = v_attempt.exam_id ORDER BY md5(q.id::text || v_uid::text)
  LOOP
    v_pick := NULLIF(v_validated->>(v_item.id::text), '')::integer;
    v_total := v_total + v_item.points;
    IF v_pick IS NULL THEN v_skip := v_skip + 1;
    ELSIF v_pick = v_item.correct THEN v_correct := v_correct + 1; v_score := v_score + v_item.points;
    ELSE v_wrong := v_wrong + 1; v_score := v_score - (v_exam.negative_mark * v_item.points); END IF;
    v_details := v_details || jsonb_build_object('id', v_item.id, 'question', v_item.question, 'options', to_jsonb(v_item.options),
      'correct', v_item.correct, 'picked', v_pick, 'points', v_item.points);
  END LOOP;
  v_score := GREATEST(v_score, 0);
  UPDATE public.live_exam_attempts SET submitted_at = now(), answers = v_validated, correct = v_correct, incorrect = v_wrong,
    unanswered = v_skip, total = v_total, score = v_score, details = v_details WHERE id = _attempt_id;
  RETURN _attempt_id;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.submit_live_exam(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_live_exam(uuid, jsonb) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.submit_mcq(text, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.submit_practice_mcq(text, uuid, uuid[], jsonb, integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_live_exam_leaderboard(uuid) FROM PUBLIC, anon;