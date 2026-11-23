-- Add indexes for foreign-key columns used by exam and question lookups.
create index if not exists idx_exam_attempts_chapter_id
  on public.exam_attempts(chapter_id);
create index if not exists idx_live_exam_attempts_user_id
  on public.live_exam_attempts(user_id);
create index if not exists idx_live_exam_questions_question_id
  on public.live_exam_questions(question_id);
create index if not exists idx_live_exams_created_by
  on public.live_exams(created_by);
create index if not exists idx_mcq_questions_chapter_id
  on public.mcq_questions(chapter_id);
