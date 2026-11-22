begin;
create or replace function public.get_live_exam_leaderboard(_exam_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _exam public.live_exams%rowtype; _rows jsonb;
begin
  if _uid is null then raise exception 'Not signed in'; end if;
  select * into _exam from public.live_exams where id = _exam_id and status = 'published';
  if not found then raise exception 'Exam not found'; end if;
  if not _exam.show_result then raise exception 'Result publication is disabled'; end if;
  if now() < _exam.ends_at then raise exception 'Leaderboard will be available after the exam window closes'; end if;

  with ranked as (
    select
      row_number() over (order by a.score desc, a.correct desc, a.submitted_at asc) as rank,
      coalesce(nullif(p.full_name,''), 'Student') as student_name,
      a.score, a.total, a.correct, a.incorrect, a.unanswered,
      greatest(0, extract(epoch from (a.submitted_at - a.started_at))::integer) as duration_seconds,
      (a.user_id = _uid) as is_me,
      a.user_id
    from public.live_exam_attempts a
    left join public.profiles p on p.id = a.user_id
    where a.exam_id = _exam_id and a.submitted_at is not null
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'rank',rank,'student_name',student_name,'score',score,'total',total,
    'correct',correct,'incorrect',incorrect,'unanswered',unanswered,
    'duration_seconds',duration_seconds,'is_me',is_me
  ) order by rank),'[]'::jsonb)
  into _rows
  from ranked where rank <= 20 or is_me;

  return _rows;
end;
$$;
revoke execute on function public.get_live_exam_leaderboard(uuid) from anon, public;
grant execute on function public.get_live_exam_leaderboard(uuid) to authenticated;
commit;
