-- Add teacher evaluation fields to CQ submissions.
begin;
alter table public.cq_submissions
  add column if not exists status text not null default 'pending'
    check (status in ('pending','graded')),
  add column if not exists marks numeric(6,2),
  add column if not exists feedback text not null default '';
grant update on public.cq_submissions to authenticated;
drop policy if exists "admin grade cq" on public.cq_submissions;
create policy "admin grade cq"
  on public.cq_submissions
  for update
  to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role))
  with check (public.has_role(auth.uid(), 'admin'::public.app_role));
commit;
