-- Rollback for 20261123121000_freeze_published_exam_content.sql
-- Removes only the exam-content lock triggers/functions created by that migration.
-- Does not alter questions, answers, exam papers, attempts or results.

BEGIN;
DROP TRIGGER IF EXISTS guard_live_exam_schedule ON public.live_exams;
DROP TRIGGER IF EXISTS guard_live_exam_paper_changes ON public.live_exam_questions;
DROP TRIGGER IF EXISTS guard_mcq_answer_live_exam ON public.mcq_answers;
DROP TRIGGER IF EXISTS guard_mcq_question_live_exam ON public.mcq_questions;

DROP FUNCTION IF EXISTS public.guard_live_exam_schedule_change();
DROP FUNCTION IF EXISTS public.guard_published_exam_paper_change();
DROP FUNCTION IF EXISTS public.guard_published_exam_answer_change();
DROP FUNCTION IF EXISTS public.guard_published_exam_question_change();
COMMIT;
