create or replace function public.finalize_expired_routine_exam_attempts()
returns integer
language plpgsql
security definer
set search_path=''
as $$
declare v_count integer;
begin
  if auth.uid() is null or not public.has_role(auth.uid(),'admin'::public.app_role) then
    raise exception 'Admin access required';
  end if;
  perform set_config('app.routine_exam_finalize','true',true);
  update public.routine_exam_attempts a
  set status='submitted',exam_phase='submitted',submitted_at=now(),written_submitted_at=now()
  from lateral (
    select le.written_duration_minutes,le.submission_grace_minutes
    from public.live_exams le
    where le.routine_event_id=a.routine_event_id
    order by le.created_at desc limit 1
  ) le
  where a.status='in_progress' and a.exam_phase='written'
    and a.written_started_at is not null
    and now()>a.written_started_at+make_interval(mins=>le.written_duration_minutes+le.submission_grace_minutes);
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.finalize_expired_routine_exam_attempts() from public,anon;
grant execute on function public.finalize_expired_routine_exam_attempts() to authenticated;