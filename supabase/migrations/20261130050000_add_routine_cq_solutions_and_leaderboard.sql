alter table public.cq_questions
  add column if not exists solution text not null default '';

create or replace function public.get_routine_exam_leaderboard(_event_id uuid)
returns table(rank bigint, student_name text, score numeric, total numeric, is_me boolean)
language sql
stable
security definer
set search_path = public
as $$
  with my_result as (
    select 1
    from public.routine_exam_attempts a
    where a.routine_event_id = _event_id
      and a.user_id = auth.uid()
      and a.status = 'graded'
    limit 1
  )
  select
    dense_rank() over (order by a.total_score desc nulls last) as rank,
    coalesce(nullif(p.full_name, ''), 'শিক্ষার্থী') as student_name,
    coalesce(a.total_score, 0) as score,
    coalesce(e.total_marks, 0) as total,
    (a.user_id = auth.uid()) as is_me
  from public.routine_exam_attempts a
  join public.profiles p on p.id = a.user_id
  join public.routine_events e on e.id = a.routine_event_id
  where a.routine_event_id = _event_id
    and a.status = 'graded'
    and exists (select 1 from my_result)
  order by rank, student_name;
$$;

revoke all on function public.get_routine_exam_leaderboard(uuid) from public;
revoke all on function public.get_routine_exam_leaderboard(uuid) from anon;
grant execute on function public.get_routine_exam_leaderboard(uuid) to authenticated;
