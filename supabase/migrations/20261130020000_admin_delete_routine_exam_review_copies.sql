-- Allow Admins to replace old marked copies without granting deletion of student originals.
drop policy if exists "admin delete routine exam review copies" on storage.objects;
create policy "admin delete routine exam review copies"
on storage.objects for delete to authenticated
using (
  bucket_id = 'routine-exam-answers'
  and storage.filename(name) like 'review-%'
  and has_role((select auth.uid()), 'admin'::app_role)
);
