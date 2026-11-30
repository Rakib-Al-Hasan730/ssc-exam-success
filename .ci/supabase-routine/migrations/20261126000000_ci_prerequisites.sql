-- Minimal synthetic schema prerequisites for local-only UDVASH integration tests.
create schema if not exists extensions;
create extension if not exists pgtap with schema extensions;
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
 submitted_at timestamptz, created_at timestamptz not null default now()
);
alter table public.exam_attempts enable row level security;
create policy "CI students read own practice attempts" on public.exam_attempts
 for select to authenticated using(user_id=(select auth.uid()));
grant select on public.exam_attempts to authenticated;

-- Minimal live-exam tables required by the current Production scoring RPC guard.
create table public.live_exams (
 id uuid primary key default gen_random_uuid(), status text not null default 'draft',
 starts_at timestamptz not null default now(), ends_at timestamptz not null default now(),
 duration_minutes integer not null default 45
);
create table public.live_exam_questions (
 id uuid primary key default gen_random_uuid(),
 exam_id uuid not null references public.live_exams(id) on delete cascade,
 question_id uuid not null references public.mcq_questions(id) on delete cascade
);
create table public.live_exam_attempts (
 id uuid primary key default gen_random_uuid(),
 exam_id uuid not null references public.live_exams(id) on delete cascade,
 started_at timestamptz not null default now(), submitted_at timestamptz
);
alter table public.live_exams enable row level security;
alter table public.live_exam_questions enable row level security;
alter table public.live_exam_attempts enable row level security;
revoke all on public.live_exams,public.live_exam_questions,public.live_exam_attempts from anon,authenticated;

-- Read-only copy of current Production submit_practice_mcq for this local fixture only.
create or replace function public.submit_practice_mcq(
 _subject text,_chapter_id uuid,_question_ids uuid[],_answers jsonb,_duration_seconds integer default 0
) returns uuid language plpgsql security definer set search_path=public,pg_temp as $function$
DECLARE v_uid uuid:=auth.uid(); v_id uuid; v_correct integer:=0; v_wrong integer:=0; v_skip integer:=0;
 v_total integer:=0; v_details jsonb; v_now timestamptz:=clock_timestamp();
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF COALESCE(array_length(_question_ids,1),0)=0 OR array_length(_question_ids,1)>500 THEN RAISE EXCEPTION 'Invalid question list'; END IF;
 IF _duration_seconds<0 OR _duration_seconds>86400 THEN RAISE EXCEPTION 'Invalid duration'; END IF;
 IF EXISTS(
  SELECT 1 FROM public.live_exam_questions leq JOIN public.live_exams le ON le.id=leq.exam_id
  WHERE leq.question_id=ANY(_question_ids) AND le.status='published'
   AND (le.starts_at>v_now OR le.ends_at>v_now OR EXISTS(
    SELECT 1 FROM public.live_exam_attempts a WHERE a.exam_id=le.id AND a.submitted_at IS NULL
     AND a.started_at+make_interval(mins=>le.duration_minutes)>v_now
   ))
 ) THEN RAISE EXCEPTION 'One or more questions are reserved for an upcoming or active live exam'; END IF;
 WITH qset AS (
  SELECT q.id,q.question,q.options,q.explanation,a.correct,
   CASE WHEN COALESCE(_answers,'{}'::jsonb) ? q.id::text THEN (_answers->>q.id::text)::integer ELSE NULL END picked
  FROM public.mcq_questions q JOIN public.mcq_answers a ON a.question_id=q.id
  WHERE q.id=ANY(_question_ids) AND q.subject=_subject AND (_chapter_id IS NULL OR q.chapter_id=_chapter_id)
 ), stats AS (
  SELECT count(*)::integer total,count(*) FILTER(WHERE picked=correct)::integer correct,
   count(*) FILTER(WHERE picked IS NOT NULL AND picked<>correct)::integer wrong,
   count(*) FILTER(WHERE picked IS NULL)::integer skipped,
   COALESCE(jsonb_agg(jsonb_build_object('id',id,'question',question,'options',options,'correct',correct,'picked',picked,'explanation',explanation)
   ORDER BY array_position(_question_ids,id)),'[]'::jsonb) details FROM qset
 ) SELECT total,correct,wrong,skipped,details INTO v_total,v_correct,v_wrong,v_skip,v_details FROM stats;
 IF v_total=0 THEN RAISE EXCEPTION 'No valid questions found'; END IF;
 INSERT INTO public.exam_attempts(user_id,subject,chapter_id,attempt_type,duration_seconds,correct,incorrect,unanswered,total,details,submitted_at)
 VALUES(v_uid,_subject,_chapter_id,'practice',_duration_seconds,v_correct,v_wrong,v_skip,v_total,v_details,v_now)
 RETURNING id INTO v_id;
 RETURN v_id;
END;
$function$;
revoke all on function public.submit_practice_mcq(text,uuid,uuid[],jsonb,integer) from public,anon;
grant execute on function public.submit_practice_mcq(text,uuid,uuid[],jsonb,integer) to authenticated;
