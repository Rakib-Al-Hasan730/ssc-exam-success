-- Rollback for 20261123132000_optimize_rls_policies.sql
-- Restores the prior policy names and semantics. It intentionally does not
-- undo security grants or column-level CQ submission restrictions.

BEGIN;

DROP POLICY IF EXISTS "admin insert mcq questions" ON public.mcq_questions;
DROP POLICY IF EXISTS "admin update mcq questions" ON public.mcq_questions;
DROP POLICY IF EXISTS "admin delete mcq questions" ON public.mcq_questions;
CREATE POLICY "admin write mcq" ON public.mcq_questions
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "admin insert cq questions" ON public.cq_questions;
DROP POLICY IF EXISTS "admin update cq questions" ON public.cq_questions;
DROP POLICY IF EXISTS "admin delete cq questions" ON public.cq_questions;
CREATE POLICY "admin write cq" ON public.cq_questions
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "admin insert chapters" ON public.chapters;
DROP POLICY IF EXISTS "admin update chapters" ON public.chapters;
DROP POLICY IF EXISTS "admin delete chapters" ON public.chapters;
CREATE POLICY "admin manage chapters" ON public.chapters
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "admin insert live exams" ON public.live_exams;
DROP POLICY IF EXISTS "admin update live exams" ON public.live_exams;
DROP POLICY IF EXISTS "admin delete live exams" ON public.live_exams;
CREATE POLICY "admin manage live exams" ON public.live_exams
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Restore the original direct-auth policy expressions for all remaining policies.
DROP POLICY IF EXISTS "own profile read" ON public.profiles;
CREATE POLICY "own profile read" ON public.profiles
FOR SELECT TO authenticated
USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "own profile update" ON public.profiles
FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "own roles" ON public.user_roles;
CREATE POLICY "own roles" ON public.user_roles
FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "insert own cq" ON public.cq_submissions;
CREATE POLICY "insert own cq" ON public.cq_submissions
FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "read own cq" ON public.cq_submissions;
CREATE POLICY "read own cq" ON public.cq_submissions
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "admin grade cq" ON public.cq_submissions;
CREATE POLICY "admin grade cq" ON public.cq_submissions
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "own attempts" ON public.exam_attempts;
CREATE POLICY "own attempts" ON public.exam_attempts
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "read own live exam attempts" ON public.live_exam_attempts;
CREATE POLICY "read own live exam attempts" ON public.live_exam_attempts
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "read published live exams" ON public.live_exams;
CREATE POLICY "read published live exams" ON public.live_exams
FOR SELECT TO authenticated
USING (status = 'published' OR public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "admin manage live exam questions" ON public.live_exam_questions;
CREATE POLICY "admin manage live exam questions" ON public.live_exam_questions
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "admin mcq answers" ON public.mcq_answers;
CREATE POLICY "admin mcq answers" ON public.mcq_answers
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

COMMIT;
