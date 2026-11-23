-- Rollback for 20261123120000_critical_exam_security.sql
-- Run only if that migration has been applied and before dependent later migrations.
BEGIN;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL ON TABLES TO anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL ON SEQUENCES TO anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  GRANT ALL ON TABLES TO anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  GRANT ALL ON SEQUENCES TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  INSERT INTO public.profiles
    (id, full_name, mobile, school, student_group, student_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'mobile', ''),
    COALESCE(NEW.raw_user_meta_data->>'school', ''),
    COALESCE(NEW.raw_user_meta_data->>'student_group', ''),
    NULLIF(NEW.raw_user_meta_data->>'student_id', '')
  );

  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles WHERE role = 'admin'
  ) THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin');
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student');

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$function$;

CREATE OR REPLACE FUNCTION public.check_practice_answer(_question_id uuid, _picked integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_correct integer;
  v_explanation text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF _picked < 0 OR _picked > 3 THEN RAISE EXCEPTION 'Invalid option'; END IF;
  SELECT a.correct, q.explanation INTO v_correct, v_explanation
  FROM public.mcq_answers a
  JOIN public.mcq_questions q ON q.id = a.question_id
  WHERE a.question_id = _question_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Question answer unavailable'; END IF;
  RETURN jsonb_build_object(
    'correct', v_correct,
    'is_correct', v_correct = _picked,
    'explanation', COALESCE(v_explanation, '')
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.submit_live_exam(_attempt_id uuid, _answers jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_attempt public.live_exam_attempts%rowtype;
  v_exam public.live_exams%rowtype;
  v_correct integer;
  v_wrong integer;
  v_skip integer;
  v_total numeric;
  v_score numeric;
  v_details jsonb;
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_attempt
  FROM public.live_exam_attempts
  WHERE id = _attempt_id AND user_id = v_uid
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Exam attempt not found'; END IF;
  IF v_attempt.submitted_at IS NOT NULL THEN RAISE EXCEPTION 'Already submitted'; END IF;
  SELECT * INTO v_exam FROM public.live_exams WHERE id = v_attempt.exam_id;
  IF now() > v_attempt.started_at + make_interval(mins => v_exam.duration_minutes) THEN
    NULL;
  END IF;
  WITH qset AS (
    SELECT q.id, q.question, q.options, q.explanation, a.correct, leq.points,
      CASE WHEN _answers ? q.id::text THEN (_answers->>q.id::text)::integer ELSE NULL END picked
    FROM public.live_exam_questions leq
    JOIN public.mcq_questions q ON q.id = leq.question_id
    JOIN public.mcq_answers a ON a.question_id = q.id
    WHERE leq.exam_id = v_attempt.exam_id
  ), stats AS (
    SELECT
      count(*) FILTER (WHERE picked = correct)::integer correct,
      count(*) FILTER (WHERE picked IS NOT NULL AND picked <> correct)::integer wrong,
      count(*) FILTER (WHERE picked IS NULL)::integer skipped,
      COALESCE(sum(points), 0) total,
      COALESCE(sum(CASE WHEN picked = correct THEN points
                        WHEN picked IS NOT NULL THEN -v_exam.negative_mark
                        ELSE 0 END), 0) score,
      COALESCE(jsonb_agg(jsonb_build_object(
        'id', id, 'question', question, 'options', options,
        'correct', correct, 'picked', picked,
        'explanation', explanation, 'points', points
      ) ORDER BY id), '[]'::jsonb) details
    FROM qset
  )
  SELECT correct, wrong, skipped, total, score, details
  INTO v_correct, v_wrong, v_skip, v_total, v_score, v_details
  FROM stats;
  v_score := GREATEST(0, v_score);
  UPDATE public.live_exam_attempts
  SET submitted_at = now(), correct = v_correct, incorrect = v_wrong,
      unanswered = v_skip, total = v_total, score = v_score, details = v_details
  WHERE id = _attempt_id
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$function$;

DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "own profile update"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid());

GRANT EXECUTE ON FUNCTION public.handle_new_user() TO PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rls_auto_enable() TO PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_practice_answer(uuid, integer) TO PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_live_exam(uuid, jsonb) TO PUBLIC, anon, authenticated;

COMMIT;
