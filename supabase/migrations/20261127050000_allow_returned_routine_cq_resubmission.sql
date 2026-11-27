begin;
drop policy if exists "resubmit returned routine cq" on public.routine_cq_submissions;
create policy "resubmit returned routine cq"
on public.routine_cq_submissions
for update to authenticated
using (
  user_id = (select auth.uid())
  and status = 'returned'
)
with check (
  user_id = (select auth.uid())
  and status = 'submitted'
);
commit;
