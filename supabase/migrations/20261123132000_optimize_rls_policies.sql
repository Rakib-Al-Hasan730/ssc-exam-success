-- Optimize exposed RLS policies and avoid duplicate SELECT policies.
-- All row-access conditions remain equivalent; admin ALL policies are split
-- into write-only policies so their SELECT branch does not duplicate read rules.

BEGIN;

-- Profile and role ownership policies.
DROP POLICY IF EXISTS "own profile read" ON public.profiles;
CREATE POLICY "own profile read" ON public.profiles
FOR SELECT TO authenticated
USING (
  id = (SELECT auth.uid())
  OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
);

DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "own profile update" ON public.profiles
FOR UPDATE TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "own roles" ON public.user_roles;
CREATE POLICY "own roles" ON public.user_roles
FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()));

-- MCQ questions: all signed-in users can read; only admins can write.
DROP POLICY IF EXISTS "admin write mcq" ON public.mcq_questions;
DROP POLICY IF EXISTS "admin insert mcq questions" ON public.mcq_questions;
DROP POLICY IF EXISTS "admin update mcq questions" ON public.mcq_questions;
DROP POLICY IF EXISTS "admin delete mcq questions" ON public.mcq_questions;

CREATE POLICY "admin insert mcq questions" ON public.mcq_questions
FOR INSERT TO authenticated
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY "admin update mcq questions" ON public.mcq_questions
FOR UPDATE TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY "admin delete mcq questions" ON public.mcq_questions
FOR DELETE TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

DROP POLICY IF EXISTS "read mcq" ON public.mcq_questions;
CREATE POLICY "read mcq" ON public.mcq_questions
FOR SELECT TO authenticated USING (true);

-- Answer keys remain admin-only.
DROP POLICY IF EXISTS "admin mcq answers" ON public.mcq_answers;
CREATE POLICY "admin mcq answers" ON public.mcq_answers
FOR ALL TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

-- CQ questions: all signed-in users can read; only admins can write.
DROP POLICY IF EXISTS "admin write cq" ON public.cq_questions;
DROP POLICY IF EXISTS "admin insert cq questions" ON public.cq_questions;
DROP POLICY IF EXISTS "admin update cq questions" ON public.cq_questions;
DROP POLICY IF EXISTS "admin delete cq questions" ON public.cq_questions;

CREATE POLICY "admin insert cq questions" ON public.cq_questions
FOR INSERT TO authenticated
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY "admin update cq questions" ON public.cq_questions
FOR UPDATE TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY "admin delete cq questions" ON public.cq_questions
FOR DELETE TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

DROP POLICY IF EXISTS "read cq" ON public.cq_questions;
CREATE POLICY "read cq" ON public.cq_questions
FOR SELECT TO authenticated USING (true);

-- CQ submissions: students insert/read only their own rows; admins can read all
-- and update grading fields. Column grants restrict student inserts separately.
DROP POLICY IF EXISTS "insert own cq" ON public.cq_submissions;
CREATE POLICY "insert own cq" ON public.cq_submissions
FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "read own cq" ON public.cq_submissions;
CREATE POLICY "read own cq" ON public.cq_submissions
FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
);

DROP POLICY IF EXISTS "admin grade cq" ON public.cq_submissions;
CREATE POLICY "admin grade cq" ON public.cq_submissions
FOR UPDATE TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

-- Student attempt visibility remains owner-only (or admin).
DROP POLICY IF EXISTS "own attempts" ON public.exam_attempts;
CREATE POLICY "own attempts" ON public.exam_attempts
FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
);

DROP POLICY IF EXISTS "read own live exam attempts" ON public.live_exam_attempts;
DROP POLICY IF EXISTS "students read own live attempts" ON public.live_exam_attempts;
CREATE POLICY "read own live exam attempts" ON public.live_exam_attempts
FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
);

-- Chapters: public-to-authenticated reads; admin-only writes.
DROP POLICY IF EXISTS "admin manage chapters" ON public.chapters;
DROP POLICY IF EXISTS "admin insert chapters" ON public.chapters;
DROP POLICY IF EXISTS "admin update chapters" ON public.chapters;
DROP POLICY IF EXISTS "admin delete chapters" ON public.chapters;

CREATE POLICY "admin insert chapters" ON public.chapters
FOR INSERT TO authenticated
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY "admin update chapters" ON public.chapters
FOR UPDATE TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY "admin delete chapters" ON public.chapters
FOR DELETE TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

DROP POLICY IF EXISTS "read chapters" ON public.chapters;
CREATE POLICY "read chapters" ON public.chapters
FOR SELECT TO authenticated USING (true);

-- Live exams: admins read through the read policy and are the only writers.
DROP POLICY IF EXISTS "admin manage live exams" ON public.live_exams;
DROP POLICY IF EXISTS "admin insert live exams" ON public.live_exams;
DROP POLICY IF EXISTS "admin update live exams" ON public.live_exams;
DROP POLICY IF EXISTS "admin delete live exams" ON public.live_exams;

CREATE POLICY "admin insert live exams" ON public.live_exams
FOR INSERT TO authenticated
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY "admin update live exams" ON public.live_exams
FOR UPDATE TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY "admin delete live exams" ON public.live_exams
FOR DELETE TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

DROP POLICY IF EXISTS "read published live exams" ON public.live_exams;
CREATE POLICY "read published live exams" ON public.live_exams
FOR SELECT TO authenticated
USING (
  status = 'published'
  OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
);

-- Live paper remains admin-only for direct table operations.
DROP POLICY IF EXISTS "admin manage live exam questions" ON public.live_exam_questions;
CREATE POLICY "admin manage live exam questions" ON public.live_exam_questions
FOR ALL TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

COMMIT;
