-- Two-stage routine live exam: MCQ -> handwritten Written -> upload grace.
begin;

alter table public.live_exams
  add column if not exists mcq_duration_minutes integer not null default 30 check (mcq_duration_minutes between 1 and 180),
  add column if not exists written_duration_minutes integer not null default 60 check (written_duration_minutes between 1 and 240),
  add column if not exists submission_grace_minutes integer not null default 7 check (submission_grace_minutes between 0 and 30);

alter table public.routine_exam_attempts
  add column if not exists exam_phase text not null default 'mcq' check (exam_phase in ('mcq','written','submitted')),
  add column if not exists mcq_submitted_at timestamptz,
  add column if not exists written_started_at timestamptz,
  add column if not exists written_submitted_at timestamptz;

create table if not exists public.routine_exam_written_files (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.routine_exam_attempts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  section text not null check (section in ('cq','short')),
  question_id uuid,
  bucket_id text not null default 'routine-exam-answers' check (bucket_id = 'routine-exam-answers'),
  object_path text not null unique,
  file_name text not null,
  content_type text not null check (content_type in ('image/jpeg','image/png','image/webp','application/pdf')),
  file_size bigint not null check (file_size > 0 and file_size <= 10485760),
  created_at timestamptz not null default now(),
  constraint routine_exam_written_files_cq_question_check
    check ((section = 'cq' and question_id is not null) or (section = 'short' and question_id is null))
);
create unique index if not exists routine_exam_written_files_one_cq_file
  on public.routine_exam_written_files(attempt_id, question_id) where section = 'cq';
create unique index if not exists routine_exam_written_files_one_short_file
  on public.routine_exam_written_files(attempt_id) where section = 'short';
create index if not exists routine_exam_written_files_attempt_idx
  on public.routine_exam_written_files(attempt_id, section);
alter table public.routine_exam_written_files enable row level security;

drop policy if exists "students read own routine exam written files" on public.routine_exam_written_files;
create policy "students read own routine exam written files" on public.routine_exam_written_files
for select to authenticated using (user_id=(select auth.uid()) or public.has_role((select auth.uid()),'admin'::public.app_role));
drop policy if exists "students insert own routine exam written files" on public.routine_exam_written_files;
create policy "students insert own routine exam written files" on public.routine_exam_written_files
for insert to authenticated with check (
  user_id=(select auth.uid()) and exists (
    select 1 from public.routine_exam_attempts a join public.live_exams le on le.routine_event_id=a.routine_event_id
    where a.id=attempt_id and a.user_id=(select auth.uid()) and a.status='in_progress'
      and a.exam_phase='written' and a.written_started_at is not null
      and now()<=a.written_started_at+make_interval(mins=>le.written_duration_minutes+le.submission_grace_minutes)
  )
);
drop policy if exists "students delete own routine exam written files" on public.routine_exam_written_files;
create policy "students delete own routine exam written files" on public.routine_exam_written_files
for delete to authenticated using (
  user_id=(select auth.uid()) and exists (
    select 1 from public.routine_exam_attempts a join public.live_exams le on le.routine_event_id=a.routine_event_id
    where a.id=attempt_id and a.user_id=(select auth.uid()) and a.status='in_progress'
      and a.exam_phase='written' and now()<=a.written_started_at+make_interval(mins=>le.written_duration_minutes)
  )
);
grant select,insert,delete on public.routine_exam_written_files to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('routine-exam-answers','routine-exam-answers',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "students upload own routine exam answer files" on storage.objects;
create policy "students upload own routine exam answer files" on storage.objects
for insert to authenticated with check (
  bucket_id='routine-exam-answers' and (storage.foldername(name))[1]=(select auth.uid())::text
  and exists (
    select 1 from public.routine_exam_attempts a join public.live_exams le on le.routine_event_id=a.routine_event_id
    where a.id=((storage.foldername(name))[2])::uuid and a.user_id=(select auth.uid())
      and a.status='in_progress' and a.exam_phase='written' and a.written_started_at is not null
      and now()<=a.written_started_at+make_interval(mins=>le.written_duration_minutes+le.submission_grace_minutes)
  )
);
drop policy if exists "students read own routine exam answer files" on storage.objects;
create policy "students read own routine exam answer files" on storage.objects
for select to authenticated using (
  bucket_id='routine-exam-answers' and ((storage.foldername(name))[1]=(select auth.uid())::text
  or public.has_role((select auth.uid()),'admin'::public.app_role))
);
drop policy if exists "students delete own routine exam answer files" on storage.objects;
create policy "students delete own routine exam answer files" on storage.objects
for delete to authenticated using (
  bucket_id='routine-exam-answers' and (storage.foldername(name))[1]=(select auth.uid())::text
  and exists (
    select 1 from public.routine_exam_attempts a join public.live_exams le on le.routine_event_id=a.routine_event_id
    where a.id=((storage.foldername(name))[2])::uuid and a.user_id=(select auth.uid())
      and a.status='in_progress' and a.exam_phase='written'
      and now()<=a.written_started_at+make_interval(mins=>le.written_duration_minutes)
  )
);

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
  where le.routine_event_id=v_attempt.routine_event_id and le.status='published'
    and le.starts_at<=now() and le.ends_at>=now() limit 1;
  if v_mcq is null then raise exception 'Live exam schedule unavailable'; end if;
  v_started:=least(now(),v_attempt.started_at+make_interval(mins=>v_mcq));
  update public.routine_exam_attempts set exam_phase='written',mcq_submitted_at=coalesce(mcq_submitted_at,now()),
    written_started_at=coalesce(written_started_at,v_started) where id=_attempt_id;
  return v_started;
end;
$$;
revoke all on function public.start_routine_exam_written_phase(uuid) from public,anon;
grant execute on function public.start_routine_exam_written_phase(uuid) to authenticated;

create or replace function private.guard_routine_exam_attempt()
returns trigger language plpgsql set search_path=public,pg_temp
as $$
declare v_mcq integer; v_written integer; v_grace integer;
begin
  if has_role(auth.uid(),'admin'::app_role) then return new; end if;
  new.mcq_score:=0; new.written_score:=null; new.total_score:=null; new.feedback:=''; new.graded_at:=null;
  if tg_op='INSERT' then new.exam_phase:='mcq'; new.mcq_submitted_at:=null; new.written_started_at:=null; new.written_submitted_at:=null; return new; end if;
  select le.mcq_duration_minutes,le.written_duration_minutes,le.submission_grace_minutes
    into v_mcq,v_written,v_grace from public.live_exams le
    where le.routine_event_id=new.routine_event_id and le.status='published' order by le.created_at desc limit 1;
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
    new.exam_phase:=old.exam_phase; new.mcq_submitted_at:=old.mcq_submitted_at;
    new.written_started_at:=old.written_started_at; new.written_submitted_at:=old.written_submitted_at;
  end if;
  return new;
end;
$$;
revoke all on function private.guard_routine_exam_attempt() from public,anon,authenticated;
drop trigger if exists guard_routine_exam_attempt on public.routine_exam_attempts;
create trigger guard_routine_exam_attempt before insert or update on public.routine_exam_attempts
for each row execute function private.guard_routine_exam_attempt();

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
  select le.written_duration_minutes,le.submission_grace_minutes into v_written,v_grace
  from public.live_exams le where le.routine_event_id=v_attempt.routine_event_id and le.status='published'
  order by le.created_at desc limit 1;
  if now()<=v_attempt.written_started_at+make_interval(mins=>v_written+v_grace) then return false; end if;
  perform set_config('app.routine_exam_finalize','true',true);
  update public.routine_exam_attempts set status='submitted',exam_phase='submitted',submitted_at=now(),written_submitted_at=now()
  where id=_attempt_id and status='in_progress';
  return true;
end;
$$;
revoke all on function public.finalize_expired_routine_exam_attempt(uuid) from public,anon;
grant execute on function public.finalize_expired_routine_exam_attempt(uuid) to authenticated;

create or replace function private.guard_routine_exam_written_file()
returns trigger language plpgsql set search_path=public,pg_temp
as $$
declare v_event uuid; v_cqs uuid[]; v_shorts uuid[];
begin
  select a.routine_event_id,a.selected_cq_ids,a.selected_short_ids into v_event,v_cqs,v_shorts
  from public.routine_exam_attempts a where a.id=new.attempt_id and a.user_id=new.user_id
    and a.status='in_progress' and a.exam_phase='written';
  if not found then raise exception 'Active written exam attempt not found'; end if;
  if new.section='cq' then
    if not (new.question_id=any(v_cqs)) then raise exception 'Select this CQ before uploading its answer sheet'; end if;
    if not exists(select 1 from public.routine_event_cqs ec where ec.routine_event_id=v_event and ec.cq_question_id=new.question_id) then raise exception 'CQ does not belong to this routine test'; end if;
  else
    if cardinality(v_shorts)=0 then raise exception 'Select Short Questions before uploading their answer sheet'; end if;
    if exists(select 1 from public.routine_exam_written_files f where f.attempt_id=new.attempt_id and f.section='short') then raise exception 'Short answer sheet already uploaded'; end if;
  end if;
  return new;
end;
$$;
revoke all on function private.guard_routine_exam_written_file() from public,anon,authenticated;
drop trigger if exists guard_routine_exam_written_file on public.routine_exam_written_files;
create trigger guard_routine_exam_written_file before insert on public.routine_exam_written_files
for each row execute function private.guard_routine_exam_written_file();

commit;
