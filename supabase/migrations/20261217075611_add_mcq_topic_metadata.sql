-- Admin-managed topic metadata for trustworthy topic-level performance insights.
alter table public.mcq_questions
  add column if not exists topic text;

alter table public.mcq_questions
  drop constraint if exists mcq_questions_topic_length_check;

alter table public.mcq_questions
  add constraint mcq_questions_topic_length_check
  check (topic is null or char_length(topic) <= 120);

create index if not exists idx_mcq_questions_subject_chapter_topic
  on public.mcq_questions (subject, chapter_id, topic)
  where topic is not null;
