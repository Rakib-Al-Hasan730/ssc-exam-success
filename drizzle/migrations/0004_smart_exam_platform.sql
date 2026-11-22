-- Smart chapter-wise practice and scheduled live exams.
begin;

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  chapter_no integer not null check (chapter_no > 0),
  title text not null,
  title_bn text not null default '',
  created_at timestamptz not null default now(),
  unique(subject, chapter_no)
);
alter table public.chapters enable row level security;
grant select, insert, update, delete on public.chapters to authenticated;
create policy "read chapters" on public.chapters for select to authenticated using (true);
create policy "admin manage chapters" on public.chapters for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role))
  with check (public.has_role(auth.uid(), 'admin'::public.app_role));

alter table public.mcq_questions
  add column if not exists chapter_id uuid references public.chapters(id) on delete set null,
  add column if not exists explanation text not null default '',
  add column if not exists difficulty text not null default 'medium'
    check (difficulty in ('easy','medium','hard'));

alter table public.exam_attempts
  add column if not exists attempt_type text not null default 'practice'
    check (attempt_type in ('practice','legacy')),
  add column if not exists chapter_id uuid references public.chapters(id) on delete set null,
  add column if not exists duration_seconds integer not null default 0;

create table if not exists public.live_exams (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  duration_minutes integer not null check (duration_minutes between 1 and 240),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  negative_mark numeric(5,2) not null default 0 check (negative_mark between 0 and 10),
  status text not null default 'draft' check (status in ('draft','published','cancelled')),
  show_result boolean not null default true,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
alter table public.live_exams enable row level security;
grant select, insert, update, delete on public.live_exams to authenticated;
create policy "students read published exams" on public.live_exams for select to authenticated
  using (status = 'published' or public.has_role(auth.uid(), 'admin'::public.app_role));
create policy "admin manage live exams" on public.live_exams for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role))
  with check (public.has_role(auth.uid(), 'admin'::public.app_role));

create table if not exists public.live_exam_questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.live_exams(id) on delete cascade,
  question_id uuid not null references public.mcq_questions(id) on delete restrict,
  position integer not null check (position > 0),
  points numeric(5,2) not null default 1 check (points > 0),
  unique(exam_id, question_id),
  unique(exam_id, position)
);
alter table public.live_exam_questions enable row level security;
grant select, insert, update, delete on public.live_exam_questions to authenticated;
create policy "admin manage live exam questions" on public.live_exam_questions for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role))
  with check (public.has_role(auth.uid(), 'admin'::public.app_role));

create table if not exists public.live_exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.live_exams(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  correct integer not null default 0,
  incorrect integer not null default 0,
  unanswered integer not null default 0,
  score numeric(8,2) not null default 0,
  total numeric(8,2) not null default 0,
  details jsonb not null default '[]'::jsonb,
  unique(exam_id, user_id)
);
alter table public.live_exam_attempts enable row level security;
grant select on public.live_exam_attempts to authenticated;
create policy "students read own live attempts" on public.live_exam_attempts for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'::public.app_role));

create or replace function public.submit_practice_mcq(
  _subject text, _chapter_id uuid, _question_ids uuid[], _answers jsonb, _duration_seconds integer default 0
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _c int := 0; _w int := 0; _u int := 0;
  _details jsonb := '[]'::jsonb; _id uuid; r record; _pick int;
begin
  if _uid is null then raise exception 'Not signed in'; end if;
  if coalesce(array_length(_question_ids, 1), 0) = 0 then raise exception 'No questions selected'; end if;
  if array_length(_question_ids, 1) > 500 then raise exception 'Too many questions'; end if;
  for r in
    select q.id, q.question, q.options, a.correct, q.explanation
    from public.mcq_questions q
    join public.mcq_answers a on a.question_id = q.id
    where q.id = any(_question_ids) and q.subject = _subject
      and (_chapter_id is null or q.chapter_id = _chapter_id)
  loop
    _pick := nullif(_answers->>(r.id::text), '')::int;
    if _pick is null then _u := _u + 1;
    elsif _pick = r.correct then _c := _c + 1;
    else _w := _w + 1; end if;
    _details := _details || jsonb_build_object(
      'id', r.id, 'question', r.question, 'options', to_jsonb(r.options),
      'correct', r.correct, 'picked', _pick, 'explanation', r.explanation
    );
  end loop;
  if jsonb_array_length(_details) <> array_length(_question_ids, 1) then
    raise exception 'Some questions are unavailable';
  end if;
  insert into public.exam_attempts(user_id, subject, correct, incorrect, unanswered, total, details, attempt_type, chapter_id, duration_seconds)
  values (_uid, _subject, _c, _w, _u, _c + _w + _u, _details, 'practice', _chapter_id, greatest(_duration_seconds,0))
  returning id into _id;
  return _id;
end;
$$;
revoke execute on function public.submit_practice_mcq(text, uuid, uuid[], jsonb, integer) from anon, public;
grant execute on function public.submit_practice_mcq(text, uuid, uuid[], jsonb, integer) to authenticated;

create or replace function public.start_live_exam(_exam_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid(); _exam public.live_exams%rowtype; _attempt public.live_exam_attempts%rowtype; _paper jsonb;
begin
  if _uid is null then raise exception 'Not signed in'; end if;
  select * into _exam from public.live_exams where id = _exam_id and status = 'published';
  if not found then raise exception 'Exam is not available'; end if;
  if now() < _exam.starts_at or now() > _exam.ends_at then raise exception 'Exam is outside its scheduled time'; end if;
  insert into public.live_exam_attempts(exam_id,user_id)
    values (_exam_id,_uid)
    on conflict (exam_id,user_id) do nothing;
  select * into _attempt from public.live_exam_attempts where exam_id = _exam_id and user_id = _uid;
  if _attempt.submitted_at is not null then raise exception 'You have already submitted this exam'; end if;
  if now() > _attempt.started_at + make_interval(mins => _exam.duration_minutes) then
    raise exception 'Your exam time has expired';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',q.id,'question',q.question,'options',to_jsonb(q.options),'position',leq.position,'points',leq.points
  ) order by leq.position),'[]'::jsonb)
  into _paper
  from public.live_exam_questions leq
  join public.mcq_questions q on q.id = leq.question_id
  where leq.exam_id = _exam_id;
  if jsonb_array_length(_paper) = 0 then raise exception 'This exam has no questions'; end if;
  return jsonb_build_object(
    'attempt_id',_attempt.id,'exam_id',_exam.id,'title',_exam.title,
    'duration_minutes',_exam.duration_minutes,'negative_mark',_exam.negative_mark,
    'started_at',_attempt.started_at,'questions',_paper
  );
end;
$$;
revoke execute on function public.start_live_exam(uuid) from anon, public;
grant execute on function public.start_live_exam(uuid) to authenticated;

create or replace function public.submit_live_exam(_attempt_id uuid, _answers jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid(); _attempt public.live_exam_attempts%rowtype;
  _exam public.live_exams%rowtype; _c int := 0; _w int := 0; _u int := 0;
  _score numeric(8,2) := 0; _total numeric(8,2) := 0;
  _details jsonb := '[]'::jsonb; _r record; _pick int;
begin
  if _uid is null then raise exception 'Not signed in'; end if;
  select * into _attempt from public.live_exam_attempts where id = _attempt_id and user_id = _uid for update;
  if not found then raise exception 'Exam attempt not found'; end if;
  if _attempt.submitted_at is not null then raise exception 'Exam already submitted'; end if;
  select * into _exam from public.live_exams where id = _attempt.exam_id;
  for _r in
    select q.id,q.question,q.options,a.correct,leq.points
    from public.live_exam_questions leq
    join public.mcq_questions q on q.id = leq.question_id
    join public.mcq_answers a on a.question_id = q.id
    where leq.exam_id = _exam.id order by leq.position
  loop
    _pick := nullif(_answers->>(_r.id::text), '')::int;
    _total := _total + _r.points;
    if _pick is null then _u := _u + 1;
    elsif _pick = _r.correct then _c := _c + 1; _score := _score + _r.points;
    else _w := _w + 1; _score := _score - (_exam.negative_mark * _r.points); end if;
    _details := _details || jsonb_build_object(
      'id',_r.id,'question',_r.question,'options',to_jsonb(_r.options),
      'correct',_r.correct,'picked',_pick,'points',_r.points
    );
  end loop;
  update public.live_exam_attempts set submitted_at = now(), correct = _c, incorrect = _w,
    unanswered = _u, score = greatest(_score,0), total = _total, details = _details
  where id = _attempt_id;
  return _attempt_id;
end;
$$;
revoke execute on function public.submit_live_exam(uuid, jsonb) from anon, public;
grant execute on function public.submit_live_exam(uuid, jsonb) to authenticated;

commit;
