-- Restore the complete admin CQ grading schema and its UPDATE policy.
-- The live database currently lacks status/marks/feedback columns as well.

BEGIN;

ALTER TABLE public.cq_submissions
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','graded')),
  ADD COLUMN IF NOT EXISTS marks numeric(6,2),
  ADD COLUMN IF NOT EXISTS feedback text NOT NULL DEFAULT '';

GRANT UPDATE ON public.cq_submissions TO authenticated;

DROP POLICY IF EXISTS "admin grade cq" ON public.cq_submissions;
CREATE POLICY "admin grade cq"
ON public.cq_submissions
FOR UPDATE
TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

COMMIT;
