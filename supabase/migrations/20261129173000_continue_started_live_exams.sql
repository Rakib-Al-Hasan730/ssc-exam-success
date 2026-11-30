-- Allow students who started before the routine's join cutoff to finish both phases.
-- The join policy still checks starts_at/ends_at when the attempt is created.
-- This function validates the attempt's original start time instead of requiring the
-- overall schedule window to still be open at the MCQ -> Written transition.
create or replace function public.start_routine_exam_written_phase(_attempt_id uuid)
returns timestamptz language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_attempt public.routine_exam_attempts%rowtype; v_mcq integer; v_started timestamptz;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  select a.* into v_attempt from public.routine_exam_attempts a where a.id=_attempt_id and a.user_id=v_user for update;
  if not found then raise exception 'Exam attempt not found'; end if;
  if v_attempt.status<>'in_progress' then raise exception 'Exam is not active'; end if;
  if v_attempt.exam_phase='written' and v_attempt.written_started_at is not null then return v_attempt.written_started_at; end if;
  if v_attempt.exam_phase<>'mcq' then raise exception 'Invalid exam phase'; end if;
  select le.mcq_duration_minutes into v_mcq from public.live_exams le
  where le.routine_event_id=v_attempt.routine_event_id
    and v_attempt.started_at>=le.starts_at and v_attempt.started_at<=le.ends_at
  order by le.created_at desc limit 1;
  if v_mcq is null then raise exception 'Live exam schedule unavailable'; end if;
  v_started:=least(now(),v_attempt.started_at+make_interval(mins=>v_mcq));
  update public.routine_exam_attempts set exam_phase='written',mcq_submitted_at=coalesce(mcq_submitted_at,now()),
    written_started_at=coalesce(written_started_at,v_started) where id=_attempt_id;
  return v_started;
end;
$$;
revoke all on function public.start_routine_exam_written_phase(uuid) from public,anon;
grant execute on function public.start_routine_exam_written_phase(uuid) to authenticated;

-- Keep already-started exams working if the admin cancels the public schedule.
create or replace function private.guard_routine_exam_attempt()
returns trigger language plpgsql set search_path=public,pg_temp
as $$
declare v_mcq integer; v_written integer; v_grace integer;
begin
  if has_role(auth.uid(),'admin'::app_role) then return new; end if;
  new.mcq_score:=0; new.written_score:=null; new.total_score:=null; new.feedback:=''; new.graded_at:=null;
  if tg_op='INSERT' then new.exam_phase:='mcq'; new.mcq_submitted_at:=null; new.written_started_at:=null; new.written_submitted_at:=null; return new; end if;
  select le.mcq_duration_minutes,le.written_duration_minutes,le.submission_grace_minutes into v_mcq,v_written,v_grace
  from public.live_exams le where le.routine_event_id=new.routine_event_id order by le.created_at desc limit 1;
  if new.status='graded' then raise exception 'Only an Admin can grade a routine exam'; end if;
  if coalesce(current_setting('app.routine_exam_finalize',true),'false')='true'
     and old.status='in_progress' and new.status='submitted' and old.exam_phase='written' then
    new.exam_phase:='submitted'; new.written_submitted_at:=coalesce(new.written_submitted_at,now()); new.submitted_at:=coalesce(new.submitted_at,now()); return new;
  end if;
  if old.status='in_progress' and new.status='submitted' then
    if old.exam_phase<>'written' or old.written_started_at is null then raise exception 'Written phase has not started'; end if;
    if now()>old.written_started_at+make_interval(mins=>v_written+v_grace) then raise exception 'Submission grace period has expired'; end if;
    new.exam_phase:='submitted'; new.written_submitted_at:=coalesce(new.written_submitted_at,now()); new.submitted_at:=coalesce(new.submitted_at,now());
  elsif old.status='in_progress' then
    if old.exam_phase='mcq' and now()>old.started_at+make_interval(mins=>v_mcq) and new.mcq_answers is distinct from old.mcq_answers then raise exception 'MCQ time has expired'; end if;
    if old.exam_phase='written' and now()>old.written_started_at+make_interval(mins=>v_written)
      and (new.cq_answers is distinct from old.cq_answers or new.short_answers is distinct from old.short_answers
        or new.selected_cq_ids is distinct from old.selected_cq_ids or new.selected_short_ids is distinct from old.selected_short_ids)
      then raise exception 'Written answer time has expired; only file submission is allowed during grace'; end if;
    new.exam_phase:=old.exam_phase; new.mcq_submitted_at:=old.mcq_submitted_at; new.written_started_at:=old.written_started_at; new.written_submitted_at:=old.written_submitted_at;
  end if;
  return new;
end;
$$;
revoke all on function private.guard_routine_exam_attempt() from public,anon,authenticated;
drop trigger if exists guard_routine_exam_attempt on public.routine_exam_attempts;
create trigger guard_routine_exam_attempt before insert or update on public.routine_exam_attempts for each row execute function private.guard_routine_exam_attempt();

create or replace function public.finalize_expired_routine_exam_attempt(_attempt_id uuid)
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_attempt public.routine_exam_attempts%rowtype; v_written integer; v_grace integer;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  select a.* into v_attempt from public.routine_exam_attempts a where a.id=_attempt_id and a.user_id=v_user for update;
  if not found then raise exception 'Exam attempt not found'; end if;
  if v_attempt.status in ('submitted','graded') then return true; end if;
  if v_attempt.status<>'in_progress' or v_attempt.exam_phase<>'written' or v_attempt.written_started_at is null then return false; end if;
  select le.written_duration_minutes,le.submission_grace_minutes into v_written,v_grace from public.live_exams le
  where le.routine_event_id=v_attempt.routine_event_id order by le.created_at desc limit 1;
  if now()<=v_attempt.written_started_at+make_interval(mins=>v_written+v_grace) then return false; end if;
  perform set_config('app.routine_exam_finalize','true',true);
  update public.routine_exam_attempts set status='submitted',exam_phase='submitted',submitted_at=now(),written_submitted_at=now()
  where id=_attempt_id and status='in_progress';
  return true;
end;
$$;
revoke all on function public.finalize_expired_routine_exam_attempt(uuid) from public,anon;
grant execute on function public.finalize_expired_routine_exam_attempt(uuid) to authenticated;