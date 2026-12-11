-- Keep Set numbers unique for each original routine event.
create unique index if not exists routine_events_parent_set_unique_idx
on public.routine_events ((coalesce(parent_event_id, id)), set_no);
