-- Indexes for the most common student/admin list and exam lookup paths.
-- IF NOT EXISTS makes this safe to apply if an equivalent index was added manually.

CREATE INDEX IF NOT EXISTS exam_attempts_user_created_idx
  ON public.exam_attempts (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS live_exam_attempts_user_started_idx
  ON public.live_exam_attempts (user_id, started_at DESC);

CREATE INDEX IF NOT EXISTS live_exam_attempts_user_unsubmitted_idx
  ON public.live_exam_attempts (user_id, exam_id)
  WHERE submitted_at IS NULL;

CREATE INDEX IF NOT EXISTS cq_submissions_user_created_idx
  ON public.cq_submissions (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS cq_submissions_created_idx
  ON public.cq_submissions (created_at DESC);

CREATE INDEX IF NOT EXISTS live_exam_questions_question_idx
  ON public.live_exam_questions (question_id);

CREATE INDEX IF NOT EXISTS mcq_questions_subject_chapter_created_idx
  ON public.mcq_questions (subject, chapter_id, created_at);

CREATE INDEX IF NOT EXISTS mcq_questions_chapter_id_idx
  ON public.mcq_questions (chapter_id);

CREATE INDEX IF NOT EXISTS live_exams_created_by_idx
  ON public.live_exams (created_by);
