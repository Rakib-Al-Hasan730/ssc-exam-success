-- Allow topic-wise uploads without requiring Short Question selections.
-- Keep the existing CQ/SQ ownership checks unchanged.
create or replace function private.guard_routine_exam_written_file()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_event uuid;
  v_cqs uuid[];
  v_shorts uuid[];
begin
  select a.routine_event_id, a.selected_cq_ids, a.selected_short_ids
    into v_event, v_cqs, v_shorts
  from public.routine_exam_attempts a
  where a.id = new.attempt_id
    and a.user_id = new.user_id
    and a.status = 'in_progress'
    and a.exam_phase = 'written';

  if not found then
    raise exception 'Active written exam attempt not found';
  end if;

  if new.section = 'cq' then
    if not (new.question_id = any(v_cqs)) then
      raise exception 'Select this CQ before uploading its answer sheet';
    end if;
    if not exists (
      select 1 from public.routine_event_cqs ec
      where ec.routine_event_id = v_event
        and ec.cq_question_id = new.question_id
    ) then
      raise exception 'CQ does not belong to this routine test';
    end if;
  elsif new.section = 'short' then
    if cardinality(v_shorts) = 0 then
      raise exception 'Select Short Questions before uploading their answer sheet';
    end if;
    -- Each Short page/photo is stored as a separate row.
  elsif new.section = 'topic' then
    -- Topic ownership and exam-event matching are validated by
    -- validate_routine_exam_topic_file().
    null;
  else
    raise exception 'Unsupported written answer section';
  end if;

  return new;
end;
$$;
