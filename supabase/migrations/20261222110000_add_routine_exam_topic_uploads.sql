-- Topic-wise written answer uploads for PDF-only live exams.
create table if not exists public.routine_event_topics (
  id uuid primary key default gen_random_uuid(),
  routine_event_id uuid not null references public.routine_events(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (routine_event_id, id)
);

create unique index if not exists routine_event_topics_event_title_uidx
  on public.routine_event_topics (routine_event_id, lower(btrim(title)));

alter table public.routine_event_topics enable row level security;

drop policy if exists "students read published routine event topics" on public.routine_event_topics;
create policy "students read published routine event topics"
on public.routine_event_topics for select to authenticated
using (exists (
  select 1 from public.routine_events e
  join public.exam_programs p on p.id = e.program_id
  where e.id = routine_event_topics.routine_event_id
    and e.status = 'published' and p.is_published
));

drop policy if exists "admins manage routine event topics" on public.routine_event_topics;
create policy "admins manage routine event topics"
on public.routine_event_topics for all to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));

grant select, insert, update, delete on public.routine_event_topics to authenticated;

alter table public.routine_exam_written_files
  add column if not exists topic_id uuid references public.routine_event_topics(id) on delete restrict;

alter table public.routine_exam_written_files
  drop constraint if exists routine_exam_written_files_cq_question_check;
alter table public.routine_exam_written_files
  drop constraint if exists routine_exam_written_files_section_check;

alter table public.routine_exam_written_files
  add constraint routine_exam_written_files_section_check
  check (section = any (array['cq'::text, 'short'::text, 'topic'::text]));

alter table public.routine_exam_written_files
  add constraint routine_exam_written_files_cq_question_check
  check (
    (section = 'cq' and question_id is not null and topic_id is null)
    or (section = 'short' and topic_id is null)
    or (section = 'topic' and question_id is null and topic_id is not null)
  );

create or replace function public.validate_routine_exam_topic_file()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_topic_event uuid;
  v_attempt_event uuid;
begin
  if new.section <> 'topic' then
    if new.topic_id is not null then
      raise exception 'Topic ID is only valid for topic uploads';
    end if;
    return new;
  end if;

  select t.routine_event_id into v_topic_event
  from public.routine_event_topics t where t.id = new.topic_id;

  select a.routine_event_id into v_attempt_event
  from public.routine_exam_attempts a
  where a.id = new.attempt_id and a.user_id = new.user_id;

  if v_topic_event is null or v_attempt_event is null or v_topic_event <> v_attempt_event then
    raise exception 'Topic does not belong to this exam attempt';
  end if;

  return new;
end;
$$;

drop trigger if exists validate_routine_exam_topic_file on public.routine_exam_written_files;
create trigger validate_routine_exam_topic_file
before insert or update of topic_id, section, attempt_id, user_id
on public.routine_exam_written_files
for each row execute function public.validate_routine_exam_topic_file();

-- English 1st Paper–2 (Step 1, Test 15): its question paper is PDF-only,
-- so students submit written work under the syllabus topics instead of CQ text rows.
insert into public.routine_event_topics (routine_event_id, title, position)
select e.id, topic.title, topic.position
from public.routine_events e
cross join (values
  ('Matching', 1),
  ('Re-arranging', 2),
  ('Poem / Story Questions', 3),
  ('Dialogue', 4)
) as topic(title, position)
where e.subject = 'english'
  and e.stage = 1
  and e.sequence_no = 15
  and e.set_no = 1
  and e.subject_bn ilike '%১ম পত্র%'
  and e.subject_bn ilike '%২%'
on conflict (routine_event_id, lower(btrim(title))) do nothing;
