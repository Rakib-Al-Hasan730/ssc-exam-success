ALTER POLICY "own roles" ON public.user_roles
  USING (user_id = (SELECT auth.uid()));

ALTER POLICY "own profile read" ON public.profiles
  USING ((id = (SELECT auth.uid())) OR has_role((SELECT auth.uid()), 'admin'::public.app_role));

ALTER POLICY "own profile update" ON public.profiles
  USING (id = (SELECT auth.uid()));

ALTER POLICY "admin write mcq" ON public.mcq_questions
  USING (has_role((SELECT auth.uid()), 'admin'::public.app_role))
  WITH CHECK (has_role((SELECT auth.uid()), 'admin'::public.app_role));

ALTER POLICY "admin mcq answers" ON public.mcq_answers
  USING (has_role((SELECT auth.uid()), 'admin'::public.app_role))
  WITH CHECK (has_role((SELECT auth.uid()), 'admin'::public.app_role));

ALTER POLICY "admin write cq" ON public.cq_questions
  USING (has_role((SELECT auth.uid()), 'admin'::public.app_role))
  WITH CHECK (has_role((SELECT auth.uid()), 'admin'::public.app_role));

ALTER POLICY "admin grade cq submissions" ON public.cq_submissions
  USING (has_role((SELECT auth.uid()), 'admin'::public.app_role))
  WITH CHECK (has_role((SELECT auth.uid()), 'admin'::public.app_role));

ALTER POLICY "insert own cq" ON public.cq_submissions
  WITH CHECK (user_id = (SELECT auth.uid()));

ALTER POLICY "read own cq" ON public.cq_submissions
  USING ((user_id = (SELECT auth.uid())) OR has_role((SELECT auth.uid()), 'admin'::public.app_role));

ALTER POLICY "own attempts" ON public.exam_attempts
  USING ((user_id = (SELECT auth.uid())) OR has_role((SELECT auth.uid()), 'admin'::public.app_role));

ALTER POLICY "admin manage chapters" ON public.chapters
  USING (has_role((SELECT auth.uid()), 'admin'::public.app_role))
  WITH CHECK (has_role((SELECT auth.uid()), 'admin'::public.app_role));

ALTER POLICY "admin manage live exams" ON public.live_exams
  USING (has_role((SELECT auth.uid()), 'admin'::public.app_role))
  WITH CHECK (has_role((SELECT auth.uid()), 'admin'::public.app_role));

ALTER POLICY "read published live exams" ON public.live_exams
  USING ((status = 'published'::text) OR has_role((SELECT auth.uid()), 'admin'::public.app_role));

ALTER POLICY "admin manage live exam questions" ON public.live_exam_questions
  USING (has_role((SELECT auth.uid()), 'admin'::public.app_role))
  WITH CHECK (has_role((SELECT auth.uid()), 'admin'::public.app_role));
