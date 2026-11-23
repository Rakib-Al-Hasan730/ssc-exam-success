-- Production security hardening for the live Supabase schema.
-- Apply only after taking a database backup and reviewing the current schema.
-- This migration intentionally keeps existing user data and existing admin assignments.

BEGIN;

-- No unauthenticated table/sequence access is required by this application.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;

-- RLS remains the row-level boundary for authenticated CRUD. These privileges
-- are not required by the client and TRUNCATE is not protected by RLS.
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM authenticated;

-- Application clients may read their own role but cannot create or modify roles.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.user_roles FROM anon, authenticated;
GRANT SELECT ON public.user_roles TO authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon;

-- Supabase may create future public objects as supabase_admin as well.
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon;

-- Prevent students from self-grading CQ submissions through crafted INSERTs.
REVOKE INSERT ON public.cq_submissions FROM anon, authenticated;
GRANT INSERT (user_id, subject, file_paths) ON public.cq_submissions TO authenticated;

-- A new signup must always receive only the student role.
-- The previous live function promoted the first account to admin.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  INSERT INTO public.profiles
    (id, full_name, mobile, school, student_group, student_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'mobile', NEW.phone, ''),
    COALESCE(NEW.raw_user_meta_data->>'school', ''),
    COALESCE(NEW.raw_user_meta_data->>'student_group', ''),
    NULLIF(NEW.raw_user_meta_data->>'student_id', '')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$function$;

-- Trigger-only functions must not be callable through the Data API.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

-- Role checks may only inspect the currently authenticated user's own role.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
  SELECT COALESCE(
    _user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = (SELECT auth.uid())
        AND role = _role
    ),
    false
  );
$function$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Practice feedback must not reveal the answer key for questions assigned to
-- a currently published live exam (including an upcoming exam).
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
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF _question_id IS NULL OR _picked IS NULL OR _picked < 0 OR _picked > 3 THEN
    RAISE EXCEPTION 'Invalid question or option';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.live_exam_questions leq
    JOIN public.live_exams e ON e.id = leq.exam_id
    WHERE leq.question_id = _question_id
      AND e.status = 'published'
      AND (
        now() <= e.ends_at
        OR EXISTS (
          SELECT 1 FROM public.live_exam_attempts a
          WHERE a.exam_id = e.id AND a.submitted_at IS NULL
        )
      )
  ) THEN
    RAISE EXCEPTION 'Answer feedback is unavailable for a question assigned to a live exam';
  END IF;

  SELECT a.correct, q.explanation
  INTO v_correct, v_explanation
  FROM public.mcq_answers a
  JOIN public.mcq_questions q ON q.id = a.question_id
  WHERE a.question_id = _question_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Question answer unavailable';
  END IF;

  RETURN jsonb_build_object(
    'correct', v_correct,
    'is_correct', v_correct = _picked,
    'explanation', COALESCE(v_explanation, '')
  );
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.check_practice_answer(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_practice_answer(uuid, integer) TO authenticated, service_role;

-- Enforce the same five-second transport grace documented by migration 0006,
-- using database time and the earlier of the attempt duration or exam window.
-- Requests arriving after the grace period are submitted as unanswered.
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
  v_correct integer := 0;
  v_wrong integer := 0;
  v_skip integer := 0;
  v_total numeric := 0;
  v_score numeric := 0;
  v_details jsonb := '[]'::jsonb;
  v_row record;
  v_pick integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF _answers IS NULL OR jsonb_typeof(_answers) <> 'object' THEN
    _answers := '{}'::jsonb;
  END IF;

  SELECT *
  INTO v_attempt
  FROM public.live_exam_attempts
  WHERE id = _attempt_id AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Exam attempt not found';
  END IF;

  IF v_attempt.submitted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Already submitted';
  END IF;

  SELECT *
  INTO v_exam
  FROM public.live_exams
  WHERE id = v_attempt.exam_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Live exam not found';
  END IF;

  IF now() > v_attempt.started_at + make_interval(mins => v_exam.duration_minutes) + interval '5 seconds' THEN
    _answers := '{}'::jsonb;
  END IF;

  FOR v_row IN
    SELECT q.id, q.question, q.options, a.correct, leq.points
    FROM public.live_exam_questions leq
    JOIN public.mcq_questions q ON q.id = leq.question_id
    JOIN public.mcq_answers a ON a.question_id = q.id
    WHERE leq.exam_id = v_attempt.exam_id
    ORDER BY leq.position
  LOOP
    v_pick := NULLIF(_answers->>(v_row.id::text), '')::integer;
    v_total := v_total + v_row.points;

    IF v_pick IS NULL THEN
      v_skip := v_skip + 1;
    ELSIF v_pick = v_row.correct THEN
      v_correct := v_correct + 1;
      v_score := v_score + v_row.points;
    ELSE
      v_wrong := v_wrong + 1;
      v_score := v_score - (v_exam.negative_mark * v_row.points);
    END IF;

    v_details := v_details || jsonb_build_object(
      'id', v_row.id,
      'question', v_row.question,
      'options', to_jsonb(v_row.options),
      'correct', v_row.correct,
      'picked', v_pick,
      'points', v_row.points
    );
  END LOOP;

  v_score := GREATEST(v_score, 0);

  UPDATE public.live_exam_attempts
  SET submitted_at = now(),
      correct = v_correct,
      incorrect = v_wrong,
      unanswered = v_skip,
      total = v_total,
      score = v_score,
      details = v_details
  WHERE id = _attempt_id;

  RETURN _attempt_id;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.submit_live_exam(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_live_exam(uuid, jsonb) TO authenticated, service_role;

-- Prevent a profile owner from changing the row's owner ID during UPDATE.
DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "own profile update"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (id = (SELECT auth.uid()));

COMMIT;
