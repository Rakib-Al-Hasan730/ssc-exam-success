-- Rollback for 20261123131000_student_query_indexes.sql
DROP INDEX IF EXISTS public.live_exams_created_by_idx;
DROP INDEX IF EXISTS public.mcq_questions_chapter_id_idx;
DROP INDEX IF EXISTS public.mcq_questions_subject_chapter_created_idx;
DROP INDEX IF EXISTS public.live_exam_questions_question_idx;
DROP INDEX IF EXISTS public.cq_submissions_created_idx;
DROP INDEX IF EXISTS public.cq_submissions_user_created_idx;
DROP INDEX IF EXISTS public.live_exam_attempts_user_unsubmitted_idx;
DROP INDEX IF EXISTS public.live_exam_attempts_user_started_idx;
DROP INDEX IF EXISTS public.exam_attempts_user_created_idx;
