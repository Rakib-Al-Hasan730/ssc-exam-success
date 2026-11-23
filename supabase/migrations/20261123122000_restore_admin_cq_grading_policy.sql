-- Restore the missing admin grading UPDATE policy for CQ submissions.
-- The live database has grading columns but no UPDATE policy, so admin grading
-- requests currently affect zero rows under RLS.

BEGIN;

GRANT UPDATE ON public.cq_submissions TO authenticated;

DROP POLICY IF EXISTS "admin grade cq" ON public.cq_submissions;
CREATE POLICY "admin grade cq"
ON public.cq_submissions
FOR UPDATE
TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

COMMIT;
