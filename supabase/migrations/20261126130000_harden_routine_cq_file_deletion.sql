-- Close the CQ answer attachment deletion gap without widening student ownership.
-- Merge all Storage-object DELETE rules into one policy to avoid permissive-policy overlap.
-- Object removal must happen first through the Storage API; metadata is deleted afterward.
begin;

drop policy if exists "admin delete routine cq files" on public.routine_cq_submission_files;
drop policy if exists "delete own draft routine cq files" on public.routine_cq_submission_files;
create policy "delete own or admin routine cq files"
on public.routine_cq_submission_files
for delete
to authenticated
using (
  bucket_id = 'routine-cq-answers'
  and not exists (
    select 1
    from storage.objects o
    where o.bucket_id = routine_cq_submission_files.bucket_id
      and o.name = routine_cq_submission_files.object_path
  )
  and (
    public.has_role((select auth.uid()), 'admin'::public.app_role)
    or exists (
      select 1
      from public.routine_cq_submissions s
      where s.id = routine_cq_submission_files.submission_id
        and s.user_id = (select auth.uid())
        and s.status in ('draft', 'returned')
        and (storage.foldername(routine_cq_submission_files.object_path))[1] = (select auth.uid())::text
        and (storage.foldername(routine_cq_submission_files.object_path))[2] = s.id::text
    )
  )
);

-- Metadata is only valid for the private answer bucket. Student paths must match
-- both auth.uid() and the parent Draft/returned submission.
drop policy if exists "insert own or admin routine cq files" on public.routine_cq_submission_files;
create policy "insert own or admin routine cq files"
on public.routine_cq_submission_files
for insert
to authenticated
with check (
  bucket_id = 'routine-cq-answers'
  and (
    public.has_role((select auth.uid()), 'admin'::public.app_role)
    or exists (
      select 1
      from public.routine_cq_submissions s
      where s.id = routine_cq_submission_files.submission_id
        and s.user_id = (select auth.uid())
        and s.status in ('draft', 'returned')
        and (storage.foldername(routine_cq_submission_files.object_path))[1] = (select auth.uid())::text
        and (storage.foldername(routine_cq_submission_files.object_path))[2] = s.id::text
    )
  )
);

drop policy if exists "admin delete routine question media" on storage.objects;
drop policy if exists "delete own routine cq draft answers" on storage.objects;
drop policy if exists "admin delete routine cq answer objects" on storage.objects;
create policy "delete routine media or own cq answers"
on storage.objects
for delete
to authenticated
using (
  (
    bucket_id = 'routine-question-media'
    and public.has_role((select auth.uid()), 'admin'::public.app_role)
  )
  or (
    bucket_id = 'routine-cq-answers'
    and public.has_role((select auth.uid()), 'admin'::public.app_role)
  )
  or (
    bucket_id = 'routine-cq-answers'
    and owner_id = (select auth.uid())::text
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.routine_cq_submissions s
      where s.id::text = (storage.foldername(name))[2]
        and s.user_id = (select auth.uid())
        and s.status in ('draft', 'returned')
    )
  )
);

comment on policy "delete own or admin routine cq files" on public.routine_cq_submission_files
is 'Allows admins and students to delete routine answer metadata only after the matching Storage object has been removed through the Storage API; student access is limited to their own Draft/returned submissions.';

comment on policy "delete routine media or own cq answers" on storage.objects
is 'Admins may delete routine question media and any routine CQ answer object. Students may delete only their own answer objects with matching owner_id and user/submission path while the parent submission is Draft/returned, including an upload whose metadata insert failed.';

commit;
