-- Privacy-safe central merit across published, graded model and standalone live exams.
-- Only aggregate display name, average percentage and exam count are exposed.
create or replace function public.get_central_student_merit(_limit integer default 200)
returns table(
  rank bigint,
  student_name text,
  average_percentage numeric,
  graded_exams bigint,
  is_me boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with eligible_results as (
    select
      a.user_id,
      (a.total_score::numeric / nullif(e.total_marks::numeric, 0)) * 100 as percentage
    from public.routine_exam_attempts a
    join public.routine_events e on e.id = a.routine_event_id
    where a.status = 'graded'
      and a.total_score is not null
      and e.total_marks > 0
      and e.status = 'published'

    union all

    select
      a.user_id,
      (a.score::numeric / nullif(a.total::numeric, 0)) * 100 as percentage
    from public.live_exam_attempts a
    join public.live_exams e on e.id = a.exam_id
    where a.submitted_at is not null
      and a.score is not null
      and a.total > 0
      and e.status = 'published'
      and e.show_result is true
      and e.ends_at <= now()
      and e.routine_event_id is null
  ),
  student_totals as (
    select user_id, avg(percentage) as average_percentage, count(*) as graded_exams
    from eligible_results
    where percentage is not null
    group by user_id
  ),
  ranked as (
    select
      dense_rank() over (order by s.average_percentage desc, s.graded_exams desc) as merit_rank,
      coalesce(nullif(btrim(p.full_name), ''), 'শিক্ষার্থী') as display_name,
      round(s.average_percentage, 2) as avg_percentage,
      s.graded_exams,
      s.user_id
    from student_totals s
    join public.profiles p on p.id = s.user_id
  )
  select
    r.merit_rank,
    r.display_name,
    r.avg_percentage,
    r.graded_exams,
    r.user_id = auth.uid()
  from ranked r
  where auth.uid() is not null
  order by r.merit_rank, r.display_name
  limit greatest(1, least(coalesce(_limit, 10000), 10000));
$$;

revoke all on function public.get_central_student_merit(integer) from public;
revoke all on function public.get_central_student_merit(integer) from anon;
grant execute on function public.get_central_student_merit(integer) to authenticated;
