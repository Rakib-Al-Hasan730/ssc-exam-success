-- Each routine event is a self-contained question set. Existing events become Set 1.
alter table public.routine_events
  add column if not exists set_no integer not null default 1,
  add column if not exists set_label text not null default 'Set 1',
  add column if not exists parent_event_id uuid null references public.routine_events(id) on delete cascade;

alter table public.routine_events
  add constraint routine_events_set_no_positive check (set_no >= 1);

create index if not exists routine_events_parent_event_id_idx
  on public.routine_events(parent_event_id);

update public.routine_events
set set_no = 1, set_label = 'Set 1'
where set_no is null or set_label is null;
