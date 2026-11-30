-- Students may correct/remove an uploaded page during the configured upload grace period.
drop policy if exists "students delete own routine exam written files" on public.routine_exam_written_files;
create policy "students delete own routine exam written files"
on public.routine_exam_written_files for delete to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.routine_exam_attempts a
    join public.live_exams le
      on le.routine_event_id = a.routine_event_id
     and a.started_at >= le.starts_at
     and a.started_at <= le.ends_at
    where a.id = routine_exam_written_files.attempt_id
      and a.user_id = (select auth.uid())
      and a.status = 'in_progress'
      and a.exam_phase = 'written'
      and now() <= a.written_started_at + make_interval(mins => le.written_duration_minutes + le.submission_grace_minutes)
  )
);

drop policy if exists "students delete own routine exam answer files" on storage.objects;
create policy "students delete own routine exam answer files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'routine-exam-answers'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
    from public.routine_exam_attempts a
    join public.live_exams le
      on le.routine_event_id = a.routine_event_id
     and a.started_at >= le.starts_at
     and a.started_at <= le.ends_at
    where a.id = ((storage.foldername(objects.name))[2])::uuid
      and a.user_id = (select auth.uid())
      and a.status = 'in_progress'
      and a.exam_phase = 'written'
      and now() <= a.written_started_at + make_interval(mins => le.written_duration_minutes + le.submission_grace_minutes)
  )
);
