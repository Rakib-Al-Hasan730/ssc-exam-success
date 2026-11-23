-- Freeze the source questions and live-exam paper once a published exam is active.
-- Existing attempts/results are not modified.

BEGIN;

CREATE OR REPLACE FUNCTION public.guard_published_exam_question_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_question_id uuid;
BEGIN
  v_question_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.id ELSE NEW.id END;

  IF (TG_OP = 'UPDATE' AND EXISTS (
    SELECT 1 FROM public.live_exam_questions leq
    JOIN public.live_exams e ON e.id = leq.exam_id
    WHERE leq.question_id = OLD.id AND e.status = 'published'
      AND (now() <= e.ends_at OR EXISTS (
        SELECT 1 FROM public.live_exam_attempts a WHERE a.exam_id = e.id AND a.submitted_at IS NULL
      ))
  )) OR EXISTS (
    SELECT 1
    FROM public.live_exam_questions leq
    JOIN public.live_exams e ON e.id = leq.exam_id
    WHERE leq.question_id = v_question_id
      AND e.status = 'published'
      AND (
        now() <= e.ends_at
        OR EXISTS (
          SELECT 1 FROM public.live_exam_attempts a
          WHERE a.exam_id = e.id AND a.submitted_at IS NULL
        )
      )
  ) THEN
    RAISE EXCEPTION 'This question is locked because it belongs to an active published live exam';
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.guard_published_exam_question_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_mcq_question_live_exam ON public.mcq_questions;
CREATE TRIGGER guard_mcq_question_live_exam
BEFORE UPDATE OR DELETE ON public.mcq_questions
FOR EACH ROW EXECUTE FUNCTION public.guard_published_exam_question_change();

CREATE OR REPLACE FUNCTION public.guard_published_exam_answer_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_question_id uuid;
BEGIN
  v_question_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.question_id ELSE NEW.question_id END;

  IF (TG_OP = 'UPDATE' AND EXISTS (
    SELECT 1 FROM public.live_exam_questions leq
    JOIN public.live_exams e ON e.id = leq.exam_id
    WHERE leq.question_id = OLD.question_id AND e.status = 'published'
      AND (now() <= e.ends_at OR EXISTS (
        SELECT 1 FROM public.live_exam_attempts a WHERE a.exam_id = e.id AND a.submitted_at IS NULL
      ))
  )) OR EXISTS (
    SELECT 1
    FROM public.live_exam_questions leq
    JOIN public.live_exams e ON e.id = leq.exam_id
    WHERE leq.question_id = v_question_id
      AND e.status = 'published'
      AND (
        now() <= e.ends_at
        OR EXISTS (
          SELECT 1 FROM public.live_exam_attempts a
          WHERE a.exam_id = e.id AND a.submitted_at IS NULL
        )
      )
  ) THEN
    RAISE EXCEPTION 'This answer key is locked because the question belongs to an active published live exam';
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.guard_published_exam_answer_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_mcq_answer_live_exam ON public.mcq_answers;
CREATE TRIGGER guard_mcq_answer_live_exam
BEFORE INSERT OR UPDATE OR DELETE ON public.mcq_answers
FOR EACH ROW EXECUTE FUNCTION public.guard_published_exam_answer_change();

CREATE OR REPLACE FUNCTION public.guard_published_exam_paper_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_exam_id uuid;
BEGIN
  IF TG_OP <> 'INSERT' THEN
    v_exam_id := OLD.exam_id;
    IF EXISTS (
      SELECT 1 FROM public.live_exams e
      WHERE e.id = v_exam_id AND e.status = 'published'
    ) OR EXISTS (
      SELECT 1 FROM public.live_exam_attempts a WHERE a.exam_id = v_exam_id
    ) THEN
      RAISE EXCEPTION 'The paper of a published or attempted live exam is locked';
    END IF;
  END IF;

  IF TG_OP <> 'DELETE' THEN
    v_exam_id := NEW.exam_id;
    IF EXISTS (
      SELECT 1 FROM public.live_exams e
      WHERE e.id = v_exam_id AND e.status = 'published'
    ) OR EXISTS (
      SELECT 1 FROM public.live_exam_attempts a WHERE a.exam_id = v_exam_id
    ) THEN
      RAISE EXCEPTION 'The paper of a published or attempted live exam is locked';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.guard_published_exam_paper_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_live_exam_paper_changes ON public.live_exam_questions;
CREATE TRIGGER guard_live_exam_paper_changes
BEFORE INSERT OR UPDATE OR DELETE ON public.live_exam_questions
FOR EACH ROW EXECUTE FUNCTION public.guard_published_exam_paper_change();

CREATE OR REPLACE FUNCTION public.guard_live_exam_schedule_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  IF (
    NEW.title IS DISTINCT FROM OLD.title
    OR NEW.subject IS DISTINCT FROM OLD.subject
    OR NEW.duration_minutes IS DISTINCT FROM OLD.duration_minutes
    OR NEW.starts_at IS DISTINCT FROM OLD.starts_at
    OR NEW.ends_at IS DISTINCT FROM OLD.ends_at
    OR NEW.negative_mark IS DISTINCT FROM OLD.negative_mark
    OR NEW.status IS DISTINCT FROM OLD.status
    OR NEW.show_result IS DISTINCT FROM OLD.show_result
    OR NEW.created_by IS DISTINCT FROM OLD.created_by
  ) AND EXISTS (
    SELECT 1 FROM public.live_exam_attempts a WHERE a.exam_id = OLD.id
  ) THEN
    RAISE EXCEPTION 'Exam settings cannot be changed after a student has started the exam';
  END IF;

  RETURN NEW;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.guard_live_exam_schedule_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_live_exam_schedule ON public.live_exams;
CREATE TRIGGER guard_live_exam_schedule
BEFORE UPDATE ON public.live_exams
FOR EACH ROW EXECUTE FUNCTION public.guard_live_exam_schedule_change();

COMMIT;
