-- Persist per-topic question prompts, marking guides and maximum marks for Gemini review.
alter table public.routine_event_topics
  add column if not exists question_text text not null default '',
  add column if not exists model_answer text not null default '',
  add column if not exists max_marks numeric(6,2);

alter table public.routine_event_topics
  drop constraint if exists routine_event_topics_max_marks_check;
alter table public.routine_event_topics
  add constraint routine_event_topics_max_marks_check
  check (max_marks is null or (max_marks > 0 and max_marks <= 100));
