-- Avoid duplicate permissive policies for the same action on the new routine tables.
-- Admin read access is already included in each published/own-row SELECT policy.
drop policy if exists "admin manage exam programs" on public.exam_programs;
create policy "admin insert exam programs" on public.exam_programs for insert to authenticated
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "admin update exam programs" on public.exam_programs for update to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "admin delete exam programs" on public.exam_programs for delete to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists "admin manage routine events" on public.routine_events;
create policy "admin insert routine events" on public.routine_events for insert to authenticated
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "admin update routine events" on public.routine_events for update to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "admin delete routine events" on public.routine_events for delete to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists "admin manage routine event mcqs" on public.routine_event_mcqs;
create policy "admin insert routine event mcqs" on public.routine_event_mcqs for insert to authenticated
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "admin update routine event mcqs" on public.routine_event_mcqs for update to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "admin delete routine event mcqs" on public.routine_event_mcqs for delete to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists "admin manage routine event cqs" on public.routine_event_cqs;
create policy "admin insert routine event cqs" on public.routine_event_cqs for insert to authenticated
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "admin update routine event cqs" on public.routine_event_cqs for update to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "admin delete routine event cqs" on public.routine_event_cqs for delete to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists "admin manage cq media metadata" on public.cq_question_media;
create policy "admin insert cq media metadata" on public.cq_question_media for insert to authenticated
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "admin update cq media metadata" on public.cq_question_media for update to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "admin delete cq media metadata" on public.cq_question_media for delete to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists "admin grade routine cq submissions" on public.routine_cq_submissions;
drop policy if exists "update own draft routine cq submissions" on public.routine_cq_submissions;
create policy "update own or admin routine cq submissions" on public.routine_cq_submissions for update to authenticated
using (
  public.has_role((select auth.uid()), 'admin'::public.app_role)
  or (user_id=(select auth.uid()) and status in ('draft','returned'))
)
with check (
  public.has_role((select auth.uid()), 'admin'::public.app_role)
  or (
    user_id=(select auth.uid())
    and status in ('draft','returned','submitted')
    and exists (
      select 1 from public.routine_event_cqs ec
      join public.routine_events e on e.id=ec.routine_event_id
      join public.exam_programs p on p.id=e.program_id
      where ec.routine_event_id=routine_cq_submissions.routine_event_id
        and ec.cq_question_id=routine_cq_submissions.cq_question_id
        and e.status='published' and p.is_published
    )
  )
);

drop policy if exists "admin manage routine cq files" on public.routine_cq_submission_files;
drop policy if exists "insert own routine cq files" on public.routine_cq_submission_files;
create policy "insert own or admin routine cq files" on public.routine_cq_submission_files for insert to authenticated
with check (
  public.has_role((select auth.uid()), 'admin'::public.app_role)
  or exists (
    select 1 from public.routine_cq_submissions s
    where s.id=submission_id and s.user_id=(select auth.uid()) and s.status in ('draft','returned')
  )
);
create policy "admin update routine cq files" on public.routine_cq_submission_files for update to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "admin delete routine cq files" on public.routine_cq_submission_files for delete to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role));
