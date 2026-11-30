-- Allow students to attach as many answer pages as needed per CQ or Short section.
drop index if exists public.routine_exam_written_files_one_cq_file;
drop index if exists public.routine_exam_written_files_one_short_file;

-- Persist marks question-by-question and allow the teacher to publish marked copies.
alter table public.routine_exam_attempts
  add column if not exists written_question_marks jsonb not null default '{}'::jsonb;

alter table public.routine_exam_written_files
  add column if not exists review_object_path text,
  add column if not exists review_file_name text,
  add column if not exists review_content_type text,
  add column if not exists reviewed_at timestamptz;

-- Admins may upload marked copies into the existing private answer bucket.
drop policy if exists "admin upload routine exam review files" on storage.objects;
create policy "admin upload routine exam review files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'routine-exam-answers'
  and has_role((select auth.uid()), 'admin'::app_role)
);

-- Only admins may update review metadata; student ownership/read policies remain unchanged.
drop policy if exists "admin update routine exam review metadata" on public.routine_exam_written_files;
create policy "admin update routine exam review metadata"
on public.routine_exam_written_files for update to authenticated
using (has_role((select auth.uid()), 'admin'::app_role))
with check (has_role((select auth.uid()), 'admin'::app_role));
