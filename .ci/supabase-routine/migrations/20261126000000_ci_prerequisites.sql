-- Minimal synthetic schema prerequisites for local-only UDVASH integration tests.
create type public.app_role as enum ('admin', 'student');
create table public.user_roles (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 role public.app_role not null, unique(user_id,role)
);
alter table public.user_roles enable row level security;
create policy "CI users read own roles" on public.user_roles
 for select to authenticated using(user_id=(select auth.uid()));
grant select on public.user_roles to authenticated;

create or replace function public.has_role(_user_id uuid,_role public.app_role)
returns boolean language sql stable security definer
set search_path=public,pg_temp as $$
 select coalesce(_user_id=(select auth.uid()) and exists(
  select 1 from public.user_roles where user_id=(select auth.uid()) and role=_role
 ),false);
$$;
revoke all on function public.has_role(uuid,public.app_role) from public,anon;
grant execute on function public.has_role(uuid,public.app_role) to authenticated,service_role;

-- Only the isolated CI database contains this one-time role seeding RPC.
create or replace function public.ci_assign_test_role(_role public.app_role,_token text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if _token <> 'udvash-ci-fixture-token' or auth.uid() is null
   or coalesce(auth.jwt()->>'email','') not like 'udvash-%@example.com' then
   raise exception 'Test role assignment denied';
 end if;
 insert into public.user_roles(user_id,role) values(auth.uid(),_role)
 on conflict(user_id,role) do nothing;
end;
$$;
revoke all on function public.ci_assign_test_role(public.app_role,text) from public,anon;
grant execute on function public.ci_assign_test_role(public.app_role,text) to authenticated;

create table public.cq_questions (
 id uuid primary key default gen_random_uuid(), subject text not null,
 stem text not null, parts text[] not null default '{}',
 created_at timestamptz not null default now()
);
grant select on public.cq_questions to authenticated;
create table public.mcq_questions (
 id uuid primary key default gen_random_uuid(), subject text not null, question text not null,
 options text[] not null, explanation text not null default '', difficulty text not null default 'medium',
 chapter_id uuid, set_name text not null default 'Set 1', created_at timestamptz not null default now()
);
grant select on public.mcq_questions to authenticated;
create table public.mcq_answers (
 question_id uuid primary key references public.mcq_questions(id) on delete cascade,
 correct integer not null check(correct between 0 and 3)
);
revoke all on public.mcq_answers from anon,authenticated;
create table public.exam_attempts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null,
 subject text not null, chapter_id uuid, attempt_type text not null default 'practice',
 duration_seconds integer not null default 0, correct integer not null default 0,
 incorrect integer not null default 0, unanswered integer not null default 0,
 total integer not null default 0, details jsonb not null default '[]'::jsonb,
 answers jsonb not null default '{}'::jsonb, started_at timestamptz not null default now(),
 submitted_at timestamptz
);
alter table public.exam_attempts enable row level security;
create policy "CI students read own practice attempts" on public.exam_attempts
 for select to authenticated using(user_id=(select auth.uid()));
grant select on public.exam_attempts to authenticated;

create or replace function public.submit_practice_mcq(
 _subject text,_chapter_id uuid,_question_ids uuid[],_answers jsonb,_duration_seconds integer default 0
) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_id uuid; v_correct integer; v_wrong integer; v_skip integer; v_total integer; v_details jsonb;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if coalesce(array_length(_question_ids,1),0)=0 or array_length(_question_ids,1)>500 then raise exception 'Invalid question list'; end if;
 if _duration_seconds<0 or _duration_seconds>86400 then raise exception 'Invalid duration'; end if;
 with qset as (
  select q.id,q.question,q.options,q.explanation,a.correct,
   case when coalesce(_answers,'{}'::jsonb) ? q.id::text then (_answers->>q.id::text)::integer else null end picked
  from public.mcq_questions q join public.mcq_answers a on a.question_id=q.id
  where q.id=any(_question_ids) and q.subject=_subject and (_chapter_id is null or q.chapter_id=_chapter_id)
 ), stats as (
  select count(*)::integer total,count(*) filter(where picked=correct)::integer correct,
   count(*) filter(where picked is not null and picked<>correct)::integer wrong,
   count(*) filter(where picked is null)::integer skipped,
   coalesce(jsonb_agg(jsonb_build_object('id',id,'question',question,'options',options,
    'correct',correct,'picked',picked,'explanation',explanation) order by array_position(_question_ids,id)),'[]'::jsonb) details
  from qset
 )
 select total,correct,wrong,skipped,details into v_total,v_correct,v_wrong,v_skip,v_details from stats;
 if v_total=0 or v_total<>array_length(_question_ids,1) then raise exception 'No valid questions found'; end if;
 insert into public.exam_attempts(user_id,subject,chapter_id,attempt_type,duration_seconds,
  correct,incorrect,unanswered,total,details,submitted_at)
 values(auth.uid(),_subject,_chapter_id,'practice',_duration_seconds,v_correct,v_wrong,v_skip,v_total,v_details,now())
 returning id into v_id;
 return v_id;
end;
$$;
revoke all on function public.submit_practice_mcq(text,uuid,uuid[],jsonb,integer) from public,anon;
grant execute on function public.submit_practice_mcq(text,uuid,uuid[],jsonb,integer) to authenticated;
