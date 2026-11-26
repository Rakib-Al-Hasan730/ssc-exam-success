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
  public.has_role((select auth.uid()), 'admin'::public.app_role)
  or exists (
    select 1
    from public.routine_cq_submissions s
    where s.id = routine_cq_submission_files.submission_id
      and s.user_id = (select auth.uid())
      and s.status in ('draft', 'returned')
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
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.routine_cq_submission_files f
      join public.routine_cq_submissions s on s.id = f.submission_id
      where f.bucket_id = storage.objects.bucket_id
        and f.object_path = storage.objects.name
        and s.user_id = (select auth.uid())
        and s.status in ('draft', 'returned')
    )
  )
);

comment on policy "delete own or admin routine cq files" on public.routine_cq_submission_files
is 'Allows admins to clean any routine answer metadata and students to delete only their own editable Draft/returned attachments. Remove the Storage object first through the Storage API.';

comment on policy "delete routine media or own cq answers" on storage.objects
is 'Admins may delete routine question media and any routine CQ answer object. Students may delete only their own answer objects while the parent submission is Draft/returned and the matching metadata row still exists.';

commit;
