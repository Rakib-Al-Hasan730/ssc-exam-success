-- Close the CQ answer attachment deletion gap without broadening student ownership.
-- Object removal must happen first through the Storage API; the app then removes metadata.
-- The student Storage policy still requires a matching metadata row and draft/returned owner.
begin;

drop policy if exists "admin delete routine cq answer objects" on storage.objects;
create policy "admin delete routine cq answer objects"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'routine-cq-answers'
  and public.has_role((select auth.uid()), 'admin'::public.app_role)
);

drop policy if exists "delete own draft routine cq files" on public.routine_cq_submission_files;
create policy "delete own draft routine cq files"
on public.routine_cq_submission_files
for delete
to authenticated
using (
  exists (
    select 1
    from public.routine_cq_submissions s
    where s.id = routine_cq_submission_files.submission_id
      and s.user_id = (select auth.uid())
      and s.status in ('draft', 'returned')
  )
);

comment on policy "delete own draft routine cq files" on public.routine_cq_submission_files
is 'Allows a student to delete only their own attachment metadata while the submission is editable. Remove the Storage object first through the Storage API.';

comment on policy "admin delete routine cq answer objects" on storage.objects
is 'Allows admins to delete only objects in the private routine CQ answer bucket; delete metadata after successful Storage API removal.';

commit;
