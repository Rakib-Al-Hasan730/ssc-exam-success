-- Add named question sets within each chapter. Existing MCQs become Set 1.
ALTER TABLE public.mcq_questions
  ADD COLUMN IF NOT EXISTS set_name text NOT NULL DEFAULT 'Set 1';

CREATE INDEX IF NOT EXISTS mcq_questions_chapter_set_idx
  ON public.mcq_questions (chapter_id, set_name);
