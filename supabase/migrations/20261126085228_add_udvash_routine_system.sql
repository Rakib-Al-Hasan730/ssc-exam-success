-- Additive UDVASH SSC/Dakhil Model Test 2027 program, routine, media and CQ submission schema.
-- Applied to the connected Supabase project as migration version 20261126085228 on 2026-11-26 after owner authorization.
-- Keep this filename/version aligned with the remote migration history to prevent accidental re-application.

begin;

create table if not exists public.exam_programs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  title_bn text not null default '',
  description text not null default '',
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.routine_events (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.exam_programs(id) on delete cascade,
  stage smallint not null check (stage between 1 and 3),
  sequence_no integer not null check (sequence_no > 0),
  girls_exam_date date,
  boys_exam_date date,
  subject text not null,
  subject_bn text not null default '',
  syllabus text not null default '',
  exam_format text not null default '',
  duration_minutes integer not null default 0 check (duration_minutes >= 0),
  total_marks numeric(7,2),
  printed_solution_sheet boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published','cancelled')),
  instructions text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (program_id, stage, sequence_no)
);

create table if not exists public.routine_event_mcqs (
  id uuid primary key default gen_random_uuid(),
  routine_event_id uuid not null references public.routine_events(id) on delete cascade,
  question_id uuid not null references public.mcq_questions(id) on delete cascade,
  position integer not null default 0,
  unique (routine_event_id, question_id)
);

create table if not exists public.routine_event_cqs (
  id uuid primary key default gen_random_uuid(),
  routine_event_id uuid not null references public.routine_events(id) on delete cascade,
  cq_question_id uuid not null references public.cq_questions(id) on delete cascade,
  position integer not null default 0,
  unique (routine_event_id, cq_question_id)
);

create table if not exists public.cq_question_media (
  id uuid primary key default gen_random_uuid(),
  cq_question_id uuid not null references public.cq_questions(id) on delete cascade,
  bucket_id text not null default 'routine-question-media',
  object_path text not null,
  media_kind text not null default 'stimulus' check (media_kind in ('source','stimulus','diagram','table','other')),
  alt_text text not null default '',
  position integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (bucket_id, object_path)
);

create table if not exists public.routine_cq_submissions (
  id uuid primary key default gen_random_uuid(),
  routine_event_id uuid not null references public.routine_events(id) on delete cascade,
  cq_question_id uuid not null references public.cq_questions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object'),
  status text not null default 'draft' check (status in ('draft','submitted','graded','returned')),
  marks numeric(7,2),
  part_marks jsonb not null default '{}'::jsonb check (jsonb_typeof(part_marks) = 'object'),
  feedback text not null default '',
  graded_by uuid references auth.users(id) on delete set null,
  submitted_at timestamptz,
  graded_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (routine_event_id, cq_question_id, user_id)
);

create table if not exists public.routine_cq_submission_files (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.routine_cq_submissions(id) on delete cascade,
  bucket_id text not null default 'routine-cq-answers',
  object_path text not null,
  file_name text not null,
  content_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 10485760),
  created_at timestamptz not null default now(),
  unique (bucket_id, object_path)
);

create index if not exists routine_events_program_stage_date_idx on public.routine_events(program_id, stage, girls_exam_date, boys_exam_date);
create index if not exists routine_event_mcqs_event_position_idx on public.routine_event_mcqs(routine_event_id, position);
create index if not exists routine_event_cqs_event_position_idx on public.routine_event_cqs(routine_event_id, position);
create index if not exists routine_cq_submissions_user_status_idx on public.routine_cq_submissions(user_id, status, updated_at desc);
create index if not exists routine_cq_submissions_event_idx on public.routine_cq_submissions(routine_event_id, cq_question_id);

alter table public.exam_programs enable row level security;
alter table public.routine_events enable row level security;
alter table public.routine_event_mcqs enable row level security;
alter table public.routine_event_cqs enable row level security;
alter table public.cq_question_media enable row level security;
alter table public.routine_cq_submissions enable row level security;
alter table public.routine_cq_submission_files enable row level security;

drop policy if exists "read published exam programs" on public.exam_programs;
create policy "read published exam programs" on public.exam_programs for select to authenticated
using (is_published or public.has_role((select auth.uid()), 'admin'::public.app_role));
drop policy if exists "admin manage exam programs" on public.exam_programs;
create policy "admin manage exam programs" on public.exam_programs for all to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists "read published routine events" on public.routine_events;
create policy "read published routine events" on public.routine_events for select to authenticated
using (
  status = 'published' and exists (select 1 from public.exam_programs p where p.id = program_id and p.is_published)
  or public.has_role((select auth.uid()), 'admin'::public.app_role)
);
drop policy if exists "admin manage routine events" on public.routine_events;
create policy "admin manage routine events" on public.routine_events for all to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists "read routine event mcqs" on public.routine_event_mcqs;
create policy "read routine event mcqs" on public.routine_event_mcqs for select to authenticated
using (exists (select 1 from public.routine_events e join public.exam_programs p on p.id=e.program_id where e.id=routine_event_id and e.status='published' and p.is_published) or public.has_role((select auth.uid()), 'admin'::public.app_role));
drop policy if exists "admin manage routine event mcqs" on public.routine_event_mcqs;
create policy "admin manage routine event mcqs" on public.routine_event_mcqs for all to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists "read routine event cqs" on public.routine_event_cqs;
create policy "read routine event cqs" on public.routine_event_cqs for select to authenticated
using (exists (select 1 from public.routine_events e join public.exam_programs p on p.id=e.program_id where e.id=routine_event_id and e.status='published' and p.is_published) or public.has_role((select auth.uid()), 'admin'::public.app_role));
drop policy if exists "admin manage routine event cqs" on public.routine_event_cqs;
create policy "admin manage routine event cqs" on public.routine_event_cqs for all to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists "read published cq media metadata" on public.cq_question_media;
create policy "read published cq media metadata" on public.cq_question_media for select to authenticated
using (exists (select 1 from public.routine_event_cqs ec join public.routine_events e on e.id=ec.routine_event_id join public.exam_programs p on p.id=e.program_id where ec.cq_question_id=cq_question_media.cq_question_id and e.status='published' and p.is_published) or public.has_role((select auth.uid()), 'admin'::public.app_role));
drop policy if exists "admin manage cq media metadata" on public.cq_question_media;
create policy "admin manage cq media metadata" on public.cq_question_media for all to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists "read own routine cq submissions" on public.routine_cq_submissions;
create policy "read own routine cq submissions" on public.routine_cq_submissions for select to authenticated
using (user_id=(select auth.uid()) or public.has_role((select auth.uid()), 'admin'::public.app_role));
drop policy if exists "insert own routine cq submissions" on public.routine_cq_submissions;
create policy "insert own routine cq submissions" on public.routine_cq_submissions for insert to authenticated
with check (user_id=(select auth.uid()) and status='draft' and exists (select 1 from public.routine_event_cqs ec join public.routine_events e on e.id=ec.routine_event_id join public.exam_programs p on p.id=e.program_id where ec.routine_event_id=routine_cq_submissions.routine_event_id and ec.cq_question_id=routine_cq_submissions.cq_question_id and e.status='published' and p.is_published));
drop policy if exists "update own draft routine cq submissions" on public.routine_cq_submissions;
create policy "update own draft routine cq submissions" on public.routine_cq_submissions for update to authenticated
using (user_id=(select auth.uid()) and status in ('draft','returned'))
with check (user_id=(select auth.uid()) and status in ('draft','returned','submitted') and exists (select 1 from public.routine_event_cqs ec join public.routine_events e on e.id=ec.routine_event_id join public.exam_programs p on p.id=e.program_id where ec.routine_event_id=routine_cq_submissions.routine_event_id and ec.cq_question_id=routine_cq_submissions.cq_question_id and e.status='published' and p.is_published));
drop policy if exists "admin grade routine cq submissions" on public.routine_cq_submissions;
create policy "admin grade routine cq submissions" on public.routine_cq_submissions for update to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists "read own routine cq files" on public.routine_cq_submission_files;
create policy "read own routine cq files" on public.routine_cq_submission_files for select to authenticated
using (exists (select 1 from public.routine_cq_submissions s where s.id=submission_id and (s.user_id=(select auth.uid()) or public.has_role((select auth.uid()), 'admin'::public.app_role))));
drop policy if exists "insert own routine cq files" on public.routine_cq_submission_files;
create policy "insert own routine cq files" on public.routine_cq_submission_files for insert to authenticated
with check (exists (select 1 from public.routine_cq_submissions s where s.id=submission_id and s.user_id=(select auth.uid()) and s.status in ('draft','returned')));
drop policy if exists "admin manage routine cq files" on public.routine_cq_submission_files;
create policy "admin manage routine cq files" on public.routine_cq_submission_files for all to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values
 ('routine-question-media','routine-question-media',false,10485760,array['image/jpeg','image/png','image/webp']),
 ('routine-cq-answers','routine-cq-answers',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;

drop policy if exists "admin upload routine question media" on storage.objects;
create policy "admin upload routine question media" on storage.objects for insert to authenticated
with check (bucket_id='routine-question-media' and public.has_role((select auth.uid()), 'admin'::public.app_role));
drop policy if exists "read published routine question media" on storage.objects;
create policy "read published routine question media" on storage.objects for select to authenticated
using (bucket_id='routine-question-media' and (
 public.has_role((select auth.uid()), 'admin'::public.app_role)
 or exists (
   select 1 from public.cq_question_media m
   join public.routine_event_cqs ec on ec.cq_question_id=m.cq_question_id
   join public.routine_events e on e.id=ec.routine_event_id
   join public.exam_programs p on p.id=e.program_id
   where m.bucket_id=storage.objects.bucket_id and m.object_path=storage.objects.name and e.status='published' and p.is_published
 )
));
drop policy if exists "admin delete routine question media" on storage.objects;
create policy "admin delete routine question media" on storage.objects for delete to authenticated
using (bucket_id='routine-question-media' and public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists "upload own routine cq answers" on storage.objects;
create policy "upload own routine cq answers" on storage.objects for insert to authenticated
with check (bucket_id='routine-cq-answers' and (storage.foldername(name))[1]=(select auth.uid())::text and exists (select 1 from public.routine_cq_submissions s where s.id=((storage.foldername(name))[2])::uuid and s.user_id=(select auth.uid()) and s.status in ('draft','returned')));
drop policy if exists "read own or admin routine cq answers" on storage.objects;
create policy "read own or admin routine cq answers" on storage.objects for select to authenticated
using (bucket_id='routine-cq-answers' and (
 (storage.foldername(name))[1]=(select auth.uid())::text
 or public.has_role((select auth.uid()), 'admin'::public.app_role)
));
drop policy if exists "delete own routine cq draft answers" on storage.objects;
create policy "delete own routine cq draft answers" on storage.objects for delete to authenticated
using (bucket_id='routine-cq-answers' and (storage.foldername(name))[1]=(select auth.uid())::text and exists (select 1 from public.routine_cq_submission_files f join public.routine_cq_submissions s on s.id=f.submission_id where f.bucket_id=storage.objects.bucket_id and f.object_path=storage.objects.name and s.user_id=(select auth.uid()) and s.status in ('draft','returned')));

-- Seed the published program shell and exact date/subject schedule from the supplied two-page routine.
insert into public.exam_programs (slug,title,title_bn,description,is_published)
values ('ssc-model-test-2027-science','SSC / Dakhil Model Test 2027','এসএসসি / দাখিল মডেল টেস্ট ২০২৭','Routine-based chapter tests, MCQ booster tests and final model tests. Schedule transcribed from BVSSCMT27RoutineScience.pdf.',true)
on conflict (slug) do nothing;

insert into public.routine_events
(program_id,stage,sequence_no,girls_exam_date,boys_exam_date,subject,subject_bn,syllabus,exam_format,duration_minutes,total_marks,printed_solution_sheet,status)
select p.id,v.stage,v.seq,v.girls_date::date,v.boys_date::date,v.subject,v.subject_bn,v.syllabus,v.format,v.duration,v.marks,v.printed,'published'
from public.exam_programs p
cross join (values
(1,1,'2026-11-20','2026-11-21','bangla','বাংলা ১ম পত্র–১','গদ্য ও উপন্যাস: প্রত্যুপকার, ফুলের বিবাহ, সুতা, বই পড়া, অভাগীর স্বর্গ, নিরীহ বাঙালি, পল্লিসাহিত্য, আম-আঁটির ভেঁপু, মানুষ মুহম্মদ (স.), নিমগাছ, উপেক্ষিত শক্তির উদ্বোধন, প্রবাস বন্ধু, মমতাদি, একুশের গল্প, আমাদের নতুন গৌরবগাথা; উপন্যাস ১৯৭১','বহুনির্বাচনি ১ সেট + সৃজনশীল ও বর্ণনামূলক ১ সেট',90,60,true),
(1,2,'2026-11-22','2026-11-23','bangla-grammar','বাংলা ২য় পত্র–১','ব্যাকরণ পরিচ্ছেদ ১–২২; অনুচ্ছেদ রচনা, চিঠিপত্র, ভাব-সম্প্রসারণ','বহুনির্বাচনি + রচনামূলক',90,60,true),
(1,3,'2026-11-24','2026-11-25','english','ইংরেজি ১ম পত্র–১','Seen/Unseen Passage, Information Transfer, Summary, Completing Story','রচনামূলক',90,52,true),
(1,4,'2026-11-26','2026-11-27','english','ইংরেজি ২য় পত্র–১','Gap Filling, Substitution Table, Right Form of Verbs, Connectors, Short Composition','রচনামূলক',90,50,true),
(1,5,'2026-11-28','2026-11-29','math','গণিত–১','অধ্যায় ১–৫, ১১–১৩','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',90,60,true),
(1,6,'2026-11-30','2026-12-01','physics','পদার্থবিজ্ঞান–১','অধ্যায় ১–৫','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',110,55,true),
(1,7,'2026-12-02','2026-12-03','chemistry','রসায়ন–১','অধ্যায় ১–৪','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',110,55,true),
(1,8,'2026-12-04','2026-12-05','biology','জীববিজ্ঞান–১','অধ্যায় ১–৫','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',110,55,true),
(1,9,'2026-12-06','2026-12-07','bgs','বাংলাদেশ ও বিশ্বপরিচয়–১','অধ্যায় ১–৫','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',90,60,true),
(1,10,'2026-12-08','2026-12-09','religion','ধর্ম ও নৈতিক শিক্ষা–১','ইসলাম ১–৩; হিন্দুধর্ম ১–৫; বৌদ্ধধর্ম ১–৬; খ্রিষ্টধর্ম ১–৮','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',90,60,true),
(1,11,'2026-12-10','2026-12-11','hmath','উচ্চতর গণিত–১','অধ্যায় ১, ২, ৫, ৬, ৭, ৯, ১০','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',110,55,true),
(1,12,'2026-12-12','2026-12-13','ict','তথ্য ও যোগাযোগ প্রযুক্তি–১','অধ্যায় ১–৩','বহুনির্বাচনি',45,50,true),
(1,13,'2026-12-14','2026-12-15','bangla','বাংলা ১ম পত্র–২','পদ্য ও নাটক: বন্দনা, কপোতাক্ষ নদ, প্রাণ, অন্ধবধূ, ঝর্ণার গান, জীবন বিনিময়, উমর ফারুক, সেইদিন এই মাঠ, যাব আমি তোমার দেশে, আমার দেশ, বৃষ্টি, আমি কোনো আগন্তুক নই, রানার, তোমাকে পাওয়ার জন্যে, হে স্বাধীনতা, বৈশাখ; নাটক বহিপীর','বহুনির্বাচনি + সৃজনশীল/বর্ণনামূলক',90,60,true),
(1,14,'2026-12-17','2026-12-19','bangla-grammar','বাংলা ২য় পত্র–২','ব্যাকরণ পরিচ্ছেদ ২৩–৪৩; সারাংশ/সারমর্ম, সংবাদ প্রতিবেদন, প্রবন্ধ/রচনা','বহুনির্বাচনি + রচনামূলক',110,70,true),
(1,15,'2026-12-20','2026-12-21','english','ইংরেজি ১ম পত্র–২','Matching, Re-arranging, poem/story questions, Dialogue','রচনামূলক',90,48,true),
(1,16,'2026-12-22','2026-12-23','english','ইংরেজি ২য় পত্র–২','Suffixes/Prefixes, Tag Questions, Preposition, Changing Sentence, Punctuation, Paragraph, E-mail/Letter/Application','রচনামূলক',90,50,true),
(1,17,'2026-12-24','2026-12-25','math','গণিত–২','অধ্যায় ৬–৮, ১৪–১৫','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',90,60,true),
(1,18,'2026-12-26','2026-12-27','physics','পদার্থবিজ্ঞান–২','অধ্যায় ৬–৯','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',110,55,true),
(1,19,'2026-12-28','2026-12-29','chemistry','রসায়ন–২','অধ্যায় ৫–৮','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',110,55,true),
(1,20,'2026-12-30','2026-12-31','biology','জীববিজ্ঞান–২','অধ্যায় ৬–১০','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',110,55,true),
(1,21,'2027-01-01','2027-01-02','bgs','বাংলাদেশ ও বিশ্বপরিচয়–২','অধ্যায় ৬–১০','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',90,60,true),
(1,22,'2027-01-03','2027-01-04','religion','ধর্ম ও নৈতিক শিক্ষা–২','ইসলাম ৪–৫; হিন্দুধর্ম ৬–১০; বৌদ্ধধর্ম ৭–১১; খ্রিষ্টধর্ম ৯–১৫','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',90,60,true),
(1,23,'2027-01-05','2027-01-06','hmath','উচ্চতর গণিত–২','অধ্যায় ৩, ৪, ১১, ১৩','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',110,55,true),
(1,24,'2027-01-07','2027-01-08','ict','তথ্য ও যোগাযোগ প্রযুক্তি–২','অধ্যায় ৪–৬','বহুনির্বাচনি',45,50,true),
(1,25,'2027-01-09','2027-01-10','math','গণিত–৩','অধ্যায় ৯, ১০, ১৬, ১৭','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',90,60,true),
(1,26,'2027-01-11','2027-01-12','physics','পদার্থবিজ্ঞান–৩','অধ্যায় ১০–১৩','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',110,55,true),
(1,27,'2027-01-13','2027-01-14','chemistry','রসায়ন–৩','অধ্যায় ৯–১২','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',110,55,true),
(1,28,'2027-01-15','2027-01-16','biology','জীববিজ্ঞান–৩','অধ্যায় ১১–১৪','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',110,55,true),
(1,29,'2027-01-17','2027-01-18','bgs','বাংলাদেশ ও বিশ্বপরিচয়–৩','অধ্যায় ১১–১৫','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',90,60,true),
(1,30,'2027-01-19','2027-01-20','hmath','উচ্চতর গণিত–৩','অধ্যায় ৮, ১২, ১৪','বহুনির্বাচনি + সৃজনশীল/সংক্ষিপ্ত',110,55,true),
(2,1,'2027-01-22','2027-01-22','bangla','বাংলা ১ম পত্র','পূর্ণ সিলেবাস ২০২৭','MCQ ১ সেট',45,50,false),
(2,2,'2027-01-23','2027-01-23','bangla-grammar','বাংলা ২য় পত্র','পূর্ণ সিলেবাস ২০২৭','MCQ ১ সেট',45,50,false),
(2,3,'2027-01-24','2027-01-24','ict','তথ্য ও যোগাযোগ প্রযুক্তি','পূর্ণ সিলেবাস ২০২৭','MCQ ১ সেট',45,50,false),
(2,4,'2027-01-25','2027-01-25','biology','জীববিজ্ঞান','পূর্ণ সিলেবাস ২০২৭','MCQ ১ সেট',45,50,false),
(2,5,'2027-01-27','2027-01-27','math','গণিত','পূর্ণ সিলেবাস ২০২৭','MCQ ১ সেট',45,50,false),
(2,6,'2027-01-28','2027-01-28','bgs','বাংলাদেশ ও বিশ্বপরিচয়','পূর্ণ সিলেবাস ২০২৭','MCQ ১ সেট',45,50,false),
(2,7,'2027-01-29','2027-01-29','religion','ধর্ম ও নৈতিক শিক্ষা','পূর্ণ সিলেবাস ২০২৭','MCQ ১ সেট',45,50,false),
(2,8,'2027-01-31','2027-01-31','hmath','উচ্চতর গণিত','পূর্ণ সিলেবাস ২০২৭','MCQ ১ সেট',45,50,false),
(2,9,'2027-02-01','2027-02-01','physics','পদার্থবিজ্ঞান','পূর্ণ সিলেবাস ২০২৭','MCQ ১ সেট',45,50,false),
(2,10,'2027-02-02','2027-02-02','chemistry','রসায়ন','পূর্ণ সিলেবাস ২০২৭','MCQ ১ সেট',45,50,false),
(3,1,'2027-02-04','2027-02-05','bangla','বাংলা ১ম পত্র','পূর্ণ সিলেবাস ২০২৭','বোর্ড পরীক্ষার অনুরূপ',0,null,true),
(3,2,'2027-02-06','2027-02-07','english','ইংরেজি ১ম পত্র','পূর্ণ সিলেবাস ২০২৭','বোর্ড পরীক্ষার অনুরূপ',0,null,true),
(3,3,'2027-02-08','2027-02-09','bangla-grammar','বাংলা ২য় পত্র','পূর্ণ সিলেবাস ২০২৭','বোর্ড পরীক্ষার অনুরূপ',0,null,true),
(3,4,'2027-02-10','2027-02-11','english','ইংরেজি ২য় পত্র','পূর্ণ সিলেবাস ২০২৭','বোর্ড পরীক্ষার অনুরূপ',0,null,true),
(3,5,'2027-02-12','2027-02-13','math','গণিত','পূর্ণ সিলেবাস ২০২৭','বোর্ড পরীক্ষার অনুরূপ',0,null,true),
(3,6,'2027-02-14','2027-02-15','bgs','বাংলাদেশ ও বিশ্বপরিচয়','পূর্ণ সিলেবাস ২০২৭','বোর্ড পরীক্ষার অনুরূপ',0,null,true),
(3,7,'2027-02-16','2027-02-17','biology','জীববিজ্ঞান','পূর্ণ সিলেবাস ২০২৭','বোর্ড পরীক্ষার অনুরূপ',0,null,true),
(3,8,'2027-02-18','2027-02-19','religion','ধর্ম ও নৈতিক শিক্ষা','পূর্ণ সিলেবাস ২০২৭','বোর্ড পরীক্ষার অনুরূপ',0,null,true),
(3,9,'2027-02-20','2027-02-22','chemistry','রসায়ন','পূর্ণ সিলেবাস ২০২৭','বোর্ড পরীক্ষার অনুরূপ',0,null,true),
(3,10,'2027-02-23','2027-02-24','physics','পদার্থবিজ্ঞান','পূর্ণ সিলেবাস ২০২৭','বোর্ড পরীক্ষার অনুরূপ',0,null,true),
(3,11,'2027-02-25','2027-02-26','hmath','উচ্চতর গণিত','পূর্ণ সিলেবাস ২০২৭','বোর্ড পরীক্ষার অনুরূপ',0,null,true),
(3,12,'2027-02-27','2027-02-28','ict','তথ্য ও যোগাযোগ প্রযুক্তি','পূর্ণ সিলেবাস ২০২৭','বোর্ড পরীক্ষার অনুরূপ',0,null,true)
) as v(stage,seq,girls_date,boys_date,subject,subject_bn,syllabus,format,duration,marks,printed)
where p.slug='ssc-model-test-2027-science'
on conflict (program_id,stage,sequence_no) do nothing;


-- Prevent students from forging grading metadata through direct Data API writes.
-- RLS protects row ownership; this trigger separately protects grade/result columns.
create or replace function public.prevent_student_routine_cq_grade_mutation()
returns trigger
language plpgsql
set search_path = ''
as $udvash_guard$
begin
  if not public.has_role((select auth.uid()), 'admin'::public.app_role) then
    if (tg_op = 'INSERT' and (
         new.marks is not null
         or new.part_marks is distinct from '{}'::jsonb
         or new.feedback is distinct from ''
         or new.graded_by is not null
         or new.graded_at is not null
         or new.published_at is not null
       ))
       or (tg_op = 'UPDATE' and (
         new.marks is distinct from old.marks
         or new.part_marks is distinct from old.part_marks
         or new.feedback is distinct from old.feedback
         or new.graded_by is distinct from old.graded_by
         or new.graded_at is distinct from old.graded_at
         or new.published_at is distinct from old.published_at
       )) then
      raise exception 'Only admins can set routine CQ grading fields'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$udvash_guard$;

drop trigger if exists protect_routine_cq_grading_fields on public.routine_cq_submissions;
create trigger protect_routine_cq_grading_fields
before insert or update on public.routine_cq_submissions
for each row execute function public.prevent_student_routine_cq_grade_mutation();


-- Keep unpublished grading fields out of direct student Data API reads.
-- Students receive their own answers and only released/returned feedback via a scoped RPC.
revoke select on table public.routine_cq_submissions from anon, authenticated;
grant select (
  id, routine_event_id, cq_question_id, user_id, answers, status,
  submitted_at, created_at, updated_at
) on table public.routine_cq_submissions to authenticated;

create or replace function public.get_own_routine_cq_submissions(_event_id uuid)
returns table (
  id uuid, cq_question_id uuid, answers jsonb, status text,
  marks numeric, part_marks jsonb, feedback text, published_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $student_submissions$
  select s.id, s.cq_question_id, s.answers, s.status,
    case when s.status in ('graded','returned') then s.marks else null end,
    case when s.status in ('graded','returned') then s.part_marks else '{}'::jsonb end,
    case when s.status in ('graded','returned') then s.feedback else '' end,
    case when s.status in ('graded','returned') then s.published_at else null end
  from public.routine_cq_submissions s
  where s.routine_event_id = _event_id
    and s.user_id = (select auth.uid());
$student_submissions$;

create or replace function public.get_routine_cq_submissions_for_admin()
returns table (
  id uuid, routine_event_id uuid, cq_question_id uuid, user_id uuid,
  answers jsonb, status text, marks numeric, part_marks jsonb,
  feedback text, published_at timestamptz, created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $admin_submissions$
  select s.id, s.routine_event_id, s.cq_question_id, s.user_id,
    s.answers, s.status, s.marks, s.part_marks, s.feedback,
    s.published_at, s.created_at
  from public.routine_cq_submissions s
  where public.has_role((select auth.uid()), 'admin'::public.app_role)
  order by s.created_at desc
  limit 100;
$admin_submissions$;

revoke all on function public.get_own_routine_cq_submissions(uuid) from public, anon;
revoke all on function public.get_routine_cq_submissions_for_admin() from public, anon;
grant execute on function public.get_own_routine_cq_submissions(uuid) to authenticated;
grant execute on function public.get_routine_cq_submissions_for_admin() to authenticated;
commit;