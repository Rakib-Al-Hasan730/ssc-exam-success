begin;

-- Student starts a CQ paper once. The first draft row timestamp anchors the
-- event-wide deadline; later refreshes cannot restart the clock.
drop policy if exists "update own or admin routine cq submissions" on public.routine_cq_submissions;
create policy "update own or admin routine cq submissions"
on public.routine_cq_submissions
for update to authenticated
using (
  public.has_role((select auth.uid()), 'admin'::public.app_role)
  or (
    user_id = (select auth.uid())
    and (
      status = 'returned'
      or (
        status = 'draft'
        and exists (
          select 1 from public.routine_events e
          where e.id = routine_cq_submissions.routine_event_id
            and e.duration_minutes > 0
            and now() <= routine_cq_submissions.created_at + make_interval(mins => e.duration_minutes)
        )
      )
    )
  )
)
with check (
  public.has_role((select auth.uid()), 'admin'::public.app_role)
  or (
    user_id = (select auth.uid())
    and (
      status = 'returned'
      or (
        status in ('draft','submitted')
        and exists (
          select 1 from public.routine_events e
          where e.id = routine_cq_submissions.routine_event_id
            and e.duration_minutes > 0
            and now() <= routine_cq_submissions.created_at + make_interval(mins => e.duration_minutes)
        )
      )
    )
  )
);

drop policy if exists "insert own or admin routine cq files" on public.routine_cq_submission_files;
create policy "insert own or admin routine cq files"
on public.routine_cq_submission_files
for insert to authenticated
with check (
  bucket_id = 'routine-cq-answers'
  and (
    public.has_role((select auth.uid()), 'admin'::public.app_role)
    or exists (
      select 1
      from public.routine_cq_submissions s
      join public.routine_events e on e.id = s.routine_event_id
      where s.id = routine_cq_submission_files.submission_id
        and s.user_id = (select auth.uid())
        and (
          s.status = 'returned'
          or (
            s.status = 'draft'
            and e.duration_minutes > 0
            and now() <= s.created_at + make_interval(mins => e.duration_minutes)
          )
        )
    )
  )
);

drop policy if exists "upload own routine cq answers" on storage.objects;
create policy "upload own routine cq answers"
on storage.objects
for insert to authenticated
with check (
  bucket_id = 'routine-cq-answers'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
    from public.routine_cq_submissions s
    join public.routine_events e on e.id = s.routine_event_id
    where s.id = ((storage.foldername(name))[2])::uuid
      and s.user_id = (select auth.uid())
      and (
        s.status = 'returned'
        or (
          s.status = 'draft'
          and e.duration_minutes > 0
          and now() <= s.created_at + make_interval(mins => e.duration_minutes)
        )
      )
  )
);

create or replace function public.finalize_expired_routine_cq_attempt(_event_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_started_at timestamptz;
  v_duration integer;
  v_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select min(s.created_at), max(e.duration_minutes)
    into v_started_at, v_duration
  from public.routine_cq_submissions s
  join public.routine_events e on e.id = s.routine_event_id
  where s.routine_event_id = _event_id
    and s.user_id = v_user_id
    and s.status = 'draft';

  if v_started_at is null or v_duration is null
     or now() < v_started_at + make_interval(mins => v_duration) then
    return 0;
  end if;

  if not exists (
    select 1
    from public.routine_cq_submissions s
    where s.routine_event_id = _event_id
      and s.user_id = v_user_id
      and s.status = 'draft'
      and (
        exists (
          select 1 from jsonb_each_text(s.answers) a
          where btrim(a.value) <> ''
        )
        or exists (
          select 1 from public.routine_cq_submission_files f
          where f.submission_id = s.id
        )
      )
  ) then
    return 0;
  end if;

  update public.routine_cq_submissions s
  set status = 'submitted', submitted_at = now(), updated_at = now()
  where s.routine_event_id = _event_id
    and s.user_id = v_user_id
    and s.status = 'draft';

  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

revoke all on function public.finalize_expired_routine_cq_attempt(uuid) from public, anon;
grant execute on function public.finalize_expired_routine_cq_attempt(uuid) to authenticated;

commit;
