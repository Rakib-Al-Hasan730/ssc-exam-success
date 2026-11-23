-- Rollback for 20261123122000_restore_admin_cq_grading_policy.sql
BEGIN;
DROP POLICY IF EXISTS "admin grade cq" ON public.cq_submissions;
REVOKE UPDATE ON public.cq_submissions FROM authenticated;
COMMIT;
