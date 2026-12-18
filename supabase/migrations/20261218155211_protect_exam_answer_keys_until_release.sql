CREATE INDEX IF NOT EXISTS routine_event_mcqs_question_id_idx
  ON public.routine_event_mcqs (question_id);

CREATE OR REPLACE FUNCTION public.is_routine_question_reserved(_question_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.routine_event_mcqs rem
    JOIN public.routine_events re ON re.id = rem.routine_event_id
    JOIN public.exam_programs p ON p.id = re.program_id
    JOIN public.live_exams le ON le.routine_event_id = re.id
    WHERE rem.question_id = _question_id
      AND re.status = 'published'
      AND p.is_published
      AND le.status = 'published'
      AND le.ends_at > now()
  );
$function$;

REVOKE ALL ON FUNCTION public.is_routine_question_reserved(uuid) FROM PUBLIC, anon, authenticated;

DO $do$
DECLARE
  v_def text;
BEGIN
  v_def := pg_get_functiondef('public.check_practice_answer(uuid,integer)'::regprocedure);
  v_def := replace(v_def,
    $old$IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;$old$,
    $new$IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF public.is_routine_question_reserved(_question_id) THEN
   RAISE EXCEPTION 'This question is reserved for an upcoming or active routine exam';
 END IF;$new$);
  IF position('public.is_routine_question_reserved(_question_id)' in v_def) = 0 THEN
    RAISE EXCEPTION 'Could not harden check_practice_answer';
  END IF;
  EXECUTE v_def;

  v_def := pg_get_functiondef('public.submit_mcq(text,jsonb)'::regprocedure);
  v_def := replace(v_def,
    $old$IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;$old$,
    $new$IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF EXISTS (
   SELECT 1 FROM public.mcq_questions q
   WHERE q.subject = _subject AND public.is_routine_question_reserved(q.id)
 ) THEN
   RAISE EXCEPTION 'This subject contains questions reserved for an upcoming or active routine exam';
 END IF;$new$);
  IF position('public.is_routine_question_reserved(q.id)' in v_def) = 0 THEN
    RAISE EXCEPTION 'Could not harden submit_mcq';
  END IF;
  EXECUTE v_def;

  v_def := pg_get_functiondef('public.submit_practice_mcq(text,uuid,uuid[],jsonb,integer)'::regprocedure);
  v_def := replace(v_def,
    $old$IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;$old$,
    $new$IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF EXISTS (
   SELECT 1 FROM unnest(_question_ids) AS selected(id)
   WHERE public.is_routine_question_reserved(selected.id)
 ) THEN
   RAISE EXCEPTION 'One or more questions are reserved for an upcoming or active routine exam';
 END IF;$new$);
  IF position('public.is_routine_question_reserved(selected.id)' in v_def) = 0 THEN
    RAISE EXCEPTION 'Could not harden submit_practice_mcq';
  END IF;
  EXECUTE v_def;

  v_def := pg_get_functiondef('public.start_timed_chapter_exam(text,uuid,integer)'::regprocedure);
  v_def := replace(v_def,
    $old$IF _duration_seconds<60 OR _duration_seconds>14400 THEN RAISE EXCEPTION 'Duration must be between 1 and 240 minutes'; END IF;$old$,
    $new$IF _duration_seconds<60 OR _duration_seconds>14400 THEN RAISE EXCEPTION 'Duration must be between 1 and 240 minutes'; END IF;
 IF EXISTS (
   SELECT 1 FROM public.mcq_questions q
   WHERE q.subject = _subject AND q.chapter_id = _chapter_id
     AND public.is_routine_question_reserved(q.id)
 ) THEN
   RAISE EXCEPTION 'This chapter contains questions reserved for an upcoming or active routine exam';
 END IF;$new$);
  IF position('public.is_routine_question_reserved(q.id)' in v_def) = 0 THEN
    RAISE EXCEPTION 'Could not harden start_timed_chapter_exam';
  END IF;
  EXECUTE v_def;

  v_def := pg_get_functiondef('public.submit_timed_chapter_exam(uuid,jsonb)'::regprocedure);
  v_def := replace(v_def,
    $old$IF NOT FOUND OR v_attempt.attempt_type<>'timed' THEN RAISE EXCEPTION 'Timed attempt not found'; END IF;$old$,
    $new$IF NOT FOUND OR v_attempt.attempt_type<>'timed' THEN RAISE EXCEPTION 'Timed attempt not found'; END IF;
 IF EXISTS (
   SELECT 1 FROM public.mcq_questions q
   WHERE q.subject = v_attempt.subject AND q.chapter_id = v_attempt.chapter_id
     AND public.is_routine_question_reserved(q.id)
 ) THEN
   RAISE EXCEPTION 'This timed result is held until the scheduled routine exam window closes';
 END IF;$new$);
  IF position('This timed result is held until the scheduled routine exam window closes' in v_def) = 0 THEN
    RAISE EXCEPTION 'Could not harden submit_timed_chapter_exam';
  END IF;
  EXECUTE v_def;

  v_def := pg_get_functiondef('public.submit_live_exam(uuid,jsonb)'::regprocedure);
  v_def := replace(v_def,
    $old$'correct',correct,'picked',picked,'explanation',explanation,'points',points$old$,
    $new$'picked',picked,'points',points$new$);
  IF position($needle$'correct',correct,'picked',picked,'explanation',explanation,'points',points$needle$ in v_def) > 0 THEN
    RAISE EXCEPTION 'Could not remove unpublished answer keys from submit_live_exam';
  END IF;
  EXECUTE v_def;

  v_def := pg_get_functiondef('public.get_routine_exam_answer_review(uuid)'::regprocedure);
  v_def := replace(v_def,
    $old$if v_attempt_id is null then
    raise exception 'Submit this exam before viewing answer review';
  end if;$old$,
    $new$if v_attempt_id is null then
    raise exception 'Submit this exam before viewing answer review';
  end if;

  if exists (
    select 1 from public.live_exams le
    where le.routine_event_id = _event_id
      and le.status = 'published'
      and le.ends_at > now()
  ) then
    raise exception 'Answer review will be available after all scheduled batch exam windows close';
  end if;$new$);
  IF position('Answer review will be available after all scheduled batch exam windows close' in v_def) = 0 THEN
    RAISE EXCEPTION 'Could not harden get_routine_exam_answer_review';
  END IF;
  EXECUTE v_def;

  v_def := pg_get_functiondef('public.get_routine_exam_leaderboard(uuid)'::regprocedure);
  v_def := replace(v_def,
    $old$and a.status = 'graded'$old$,
    $new$and a.status = 'graded'
      and not exists (
        select 1 from public.live_exams le
        where le.routine_event_id = _event_id
          and le.status = 'published'
          and le.ends_at > now()
      )$new$);
  IF position('le.ends_at > now()' in v_def) = 0 THEN
    RAISE EXCEPTION 'Could not harden get_routine_exam_leaderboard';
  END IF;
  EXECUTE v_def;
END;
$do$;

CREATE OR REPLACE FUNCTION public.get_live_exam_attempt_review(_attempt_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_exam_id uuid;
  v_answers jsonb;
  v_show_result boolean;
  v_ends_at timestamptz;
  v_rows jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT a.exam_id, a.answers, e.show_result, e.ends_at
    INTO v_exam_id, v_answers, v_show_result, v_ends_at
  FROM public.live_exam_attempts a
  JOIN public.live_exams e ON e.id = a.exam_id
  WHERE a.id = _attempt_id
    AND a.submitted_at IS NOT NULL
    AND (a.user_id = v_uid OR public.has_role(v_uid, 'admin'::public.app_role));

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Submitted exam attempt not found';
  END IF;

  IF NOT COALESCE(v_show_result, false) OR v_ends_at > now() THEN
    RAISE EXCEPTION 'Answer review is available after the exam ends and results are published';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'question', q.question,
        'options', q.options,
        'correct', ma.correct,
        'picked', CASE WHEN COALESCE(v_answers, '{}'::jsonb) ? q.id::text
          THEN (v_answers->>q.id::text)::integer ELSE NULL END,
        'explanation', COALESCE(q.explanation, ''),
        'points', leq.points
      ) ORDER BY leq.position
    ),
    '[]'::jsonb
  )
  INTO v_rows
  FROM public.live_exam_questions leq
  JOIN public.mcq_questions q ON q.id = leq.question_id
  JOIN public.mcq_answers ma ON ma.question_id = q.id
  WHERE leq.exam_id = v_exam_id;

  RETURN v_rows;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_live_exam_attempt_review(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_live_exam_attempt_review(uuid) TO authenticated, service_role;

UPDATE public.live_exam_attempts a
SET details = CASE
  WHEN jsonb_typeof(a.details) = 'array' THEN COALESCE((
    SELECT jsonb_agg(item - 'correct' - 'explanation' ORDER BY ord)
    FROM jsonb_array_elements(a.details) WITH ORDINALITY AS entry(item, ord)
  ), '[]'::jsonb)
  ELSE a.details
END
FROM public.live_exams e
WHERE e.id = a.exam_id
  AND a.details IS NOT NULL
  AND (NOT e.show_result OR e.ends_at > now());
