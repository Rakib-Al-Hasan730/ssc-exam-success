create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  mobile text not null default '',
  school text not null default '',
  student_group text not null default '',
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create type public.app_role as enum ('admin', 'student');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid());

-- New users: profile + student role; the very first account becomes admin.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, mobile, school, student_group)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), coalesce(new.raw_user_meta_data->>'mobile',''),
          coalesce(new.raw_user_meta_data->>'school',''), coalesce(new.raw_user_meta_data->>'student_group',''));
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  insert into public.user_roles (user_id, role) values (new.id, 'student');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- MCQ questions (answers kept in a separate admin-only table so students can't see them)
create table public.mcq_questions (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  question text not null,
  options text[] not null check (array_length(options, 1) = 4),
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.mcq_questions to authenticated;
grant all on public.mcq_questions to service_role;
alter table public.mcq_questions enable row level security;
create policy "read mcq" on public.mcq_questions for select to authenticated using (true);
create policy "admin write mcq" on public.mcq_questions for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create table public.mcq_answers (
  question_id uuid primary key references public.mcq_questions(id) on delete cascade,
  correct int not null check (correct between 0 and 3)
);
grant select, insert, update, delete on public.mcq_answers to authenticated;
grant all on public.mcq_answers to service_role;
alter table public.mcq_answers enable row level security;
create policy "admin mcq answers" on public.mcq_answers for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create table public.cq_questions (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  stem text not null,
  parts text[] not null default '{}',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.cq_questions to authenticated;
grant all on public.cq_questions to service_role;
alter table public.cq_questions enable row level security;
create policy "read cq" on public.cq_questions for select to authenticated using (true);
create policy "admin write cq" on public.cq_questions for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create table public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  subject text not null,
  correct int not null,
  incorrect int not null,
  unanswered int not null,
  total int not null,
  details jsonb not null default '[]',
  created_at timestamptz not null default now()
);
grant select on public.exam_attempts to authenticated;
grant all on public.exam_attempts to service_role;
alter table public.exam_attempts enable row level security;
create policy "own attempts" on public.exam_attempts for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

-- Scores are computed in the database so students never receive answers before submitting.
create or replace function public.submit_mcq(_subject text, _answers jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid(); _c int := 0; _w int := 0; _u int := 0; _details jsonb := '[]'; _id uuid; r record; _pick int;
begin
  if _uid is null then raise exception 'Not signed in'; end if;
  for r in select q.id, q.question, q.options, a.correct from mcq_questions q join mcq_answers a on a.question_id = q.id where q.subject = _subject order by q.created_at loop
    _pick := (_answers->>(r.id::text))::int;
    if _pick is null then _u := _u + 1; elsif _pick = r.correct then _c := _c + 1; else _w := _w + 1; end if;
    _details := _details || jsonb_build_object('question', r.question, 'options', to_jsonb(r.options), 'correct', r.correct, 'picked', _pick);
  end loop;
  insert into exam_attempts (user_id, subject, correct, incorrect, unanswered, total, details)
  values (_uid, _subject, _c, _w, _u, _c + _w + _u, _details) returning id into _id;
  return _id;
end $$;
revoke execute on function public.submit_mcq(text, jsonb) from anon, public;
grant execute on function public.submit_mcq(text, jsonb) to authenticated;

create table public.cq_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  subject text not null,
  file_paths text[] not null,
  created_at timestamptz not null default now()
);
grant select, insert on public.cq_submissions to authenticated;
grant all on public.cq_submissions to service_role;
alter table public.cq_submissions enable row level security;
create policy "insert own cq" on public.cq_submissions for insert to authenticated with check (user_id = auth.uid());
create policy "read own cq" on public.cq_submissions for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

-- Sample questions
with q as (insert into public.mcq_questions (subject, question, options) values
 ('physics','What is the SI unit of force?', array['Joule','Newton','Watt','Pascal']),
 ('physics','Which is a vector quantity?', array['Mass','Speed','Velocity','Time']),
 ('physics','Acceleration due to gravity (g) is approximately:', array['8.9 m/s²','9.8 m/s²','10.8 m/s²','6.7 m/s²']),
 ('math','What is 15% of 200?', array['20','25','30','35']),
 ('math','If x + 5 = 12, x = ?', array['5','6','7','8'])
 returning id, question)
insert into public.mcq_answers (question_id, correct)
select id, case question when 'What is the SI unit of force?' then 1 when 'Which is a vector quantity?' then 2 when 'Acceleration due to gravity (g) is approximately:' then 1 when 'What is 15% of 200?' then 2 else 2 end from q;
insert into public.cq_questions (subject, stem, parts) values
 ('physics','A car starts from rest and reaches 20 m/s in 5 seconds.', array['(a) What is acceleration? 1','(b) Why is velocity a vector quantity? 2','(c) Calculate the acceleration of the car. 3','(d) Find the distance covered in 5 s and analyze. 4']);
