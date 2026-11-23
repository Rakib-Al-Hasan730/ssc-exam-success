-- Safe rollback for 20261123130000_live_exam_answer_autosave.sql.
-- Removes the autosave endpoint only. Keep the answers column and updated
-- start_live_exam/submit_live_exam functions: they provide retry-safe submission
-- and refer to the answers column. Keeping the column also preserves in-progress
-- answers already stored by students.
BEGIN;
DROP FUNCTION IF EXISTS public.save_live_exam_answers(uuid, jsonb);
COMMIT;

-- The answers column and the newer start/submit RPCs are intentionally retained.
-- Removing them requires a separate maintenance migration after no exam is active.
