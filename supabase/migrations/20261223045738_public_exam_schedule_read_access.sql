-- Expose only published exam schedule metadata to signed-out visitors.
-- Keep student attempts, answers, question content and admin fields private.
REVOKE SELECT ON TABLE public.live_exams FROM anon, PUBLIC;
GRANT SELECT ON TABLE public.live_exams TO authenticated;
GRANT SELECT (id, title, subject, starts_at, ends_at, duration_minutes, routine_event_id, batch, status)
  ON TABLE public.live_exams TO anon;
CREATE POLICY "public read published live exam schedule"
  ON public.live_exams FOR SELECT TO anon
  USING (status = 'published');

-- Publicly readable, published routine metadata only.
REVOKE SELECT ON TABLE public.exam_programs FROM anon, PUBLIC;
GRANT SELECT ON TABLE public.exam_programs TO authenticated;
GRANT SELECT (id, is_published) ON TABLE public.exam_programs TO anon;
CREATE POLICY "public read published exam program metadata"
  ON public.exam_programs FOR SELECT TO anon
  USING (is_published = true);

REVOKE SELECT ON TABLE public.routine_events FROM anon, PUBLIC;
GRANT SELECT ON TABLE public.routine_events TO authenticated;
GRANT SELECT (
  id, program_id, stage, sequence_no, girls_exam_date, boys_exam_date,
  subject, subject_bn, exam_format, duration_minutes, total_marks,
  status, set_no, set_label
) ON TABLE public.routine_events TO anon;
CREATE POLICY "public read published routine schedule"
  ON public.routine_events FOR SELECT TO anon
  USING (
    status = 'published'
    AND EXISTS (
      SELECT 1 FROM public.exam_programs p
      WHERE p.id = routine_events.program_id AND p.is_published = true
    )
  );
