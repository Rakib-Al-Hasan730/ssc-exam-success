-- Rollback for 20261123130000_live_exam_answer_autosave.sql
-- Removes only the autosave RPC and answers column. Existing exam results/details
-- remain untouched. Unsaved drafts in the new column will be discarded.

BEGIN;
DROP FUNCTION IF EXISTS public.save_live_exam_answers(uuid, jsonb);
ALTER TABLE public.live_exam_attempts DROP COLUMN IF EXISTS answers;
COMMIT;
