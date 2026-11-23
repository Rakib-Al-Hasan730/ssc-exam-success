CREATE INDEX IF NOT EXISTS idx_exam_attempts_chapter ON public.exam_attempts(chapter_id);
CREATE INDEX IF NOT EXISTS idx_live_attempts_user ON public.live_exam_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_live_questions_question ON public.live_exam_questions(question_id);
CREATE INDEX IF NOT EXISTS idx_live_exams_created_by ON public.live_exams(created_by);
CREATE INDEX IF NOT EXISTS idx_mcq_questions_chapter ON public.mcq_questions(chapter_id);