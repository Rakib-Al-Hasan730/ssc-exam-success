CREATE INDEX IF NOT EXISTS cq_questions_chapter_id_idx ON public.cq_questions (chapter_id);
CREATE INDEX IF NOT EXISTS routine_event_short_questions_short_question_id_idx ON public.routine_event_short_questions (short_question_id);
CREATE INDEX IF NOT EXISTS routine_exam_written_files_user_id_idx ON public.routine_exam_written_files (user_id);
CREATE INDEX IF NOT EXISTS short_questions_chapter_id_idx ON public.short_questions (chapter_id);
