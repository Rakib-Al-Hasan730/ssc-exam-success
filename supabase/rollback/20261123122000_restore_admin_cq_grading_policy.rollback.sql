-- Rollback for 20261123122000_restore_admin_cq_grading_policy.sql
-- Run only if CQ grading is intentionally being disabled.
BEGIN;
DROP POLICY IF EXISTS "admin grade cq" ON public.cq_submissions;
REVOKE UPDATE ON public.cq_submissions FROM authenticated;
ALTER TABLE public.cq_submissions
  DROP COLUMN IF EXISTS feedback,
  DROP COLUMN IF EXISTS marks,
  DROP COLUMN IF EXISTS status;
COMMIT;
