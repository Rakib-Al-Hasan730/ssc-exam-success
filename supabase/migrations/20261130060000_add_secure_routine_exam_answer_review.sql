create table if not exists public.cq_question_answers (
  question_id uuid primary key references public.cq_questions(id) on delete cascade,
  answer text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.cq_question_answers enable row level security;
grant select, insert, update, delete on public.cq_question_answers to authenticated;

drop policy if exists "admin manage cq question answers" on public.cq_question_answers;
create policy "admin manage cq question answers"
on public.cq_question_answers
for all
to authenticated
using (public.has_role((select auth.uid()), 'admin'::public.app_role))
with check (public.has_role((select auth.uid()), 'admin'::public.app_role));

insert into public.cq_question_answers (question_id, answer)
select id, solution from public.cq_questions
where nullif(btrim(solution), '') is not null
on conflict (question_id) do update
set answer = excluded.answer, updated_at = now();

alter table public.cq_questions drop column if exists solution;

create or replace function public.get_routine_exam_answer_review(_event_id uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_attempt_id uuid; v_review jsonb;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  select a.id into v_attempt_id from public.routine_exam_attempts a
  where a.routine_event_id = _event_id and a.user_id = v_uid and a.status in ('submitted','graded')
  order by a.created_at desc limit 1;
  if v_attempt_id is null then raise exception 'Submit this exam before viewing answer review'; end if;
  select jsonb_build_object(
    'mcq', coalesce((select jsonb_agg(jsonb_build_object('question_id',rem.question_id,'correct',ma.correct,'explanation',coalesce(mq.explanation,'')) order by rem.position)
      from public.routine_event_mcqs rem join public.mcq_questions mq on mq.id=rem.question_id left join public.mcq_answers ma on ma.question_id=rem.question_id where rem.routine_event_id=_event_id),'[]'::jsonb),
    'cq', coalesce((select jsonb_agg(jsonb_build_object('question_id',rec.cq_question_id,'answer',coalesce(cqa.answer,'')) order by rec.position)
      from public.routine_event_cqs rec left join public.cq_question_answers cqa on cqa.question_id=rec.cq_question_id where rec.routine_event_id=_event_id),'[]'::jsonb),
    'short', coalesce((select jsonb_agg(jsonb_build_object('question_id',res.short_question_id,'answer',coalesce(sqa.answer,'')) order by res.position)
      from public.routine_event_short_questions res left join public.short_question_answers sqa on sqa.question_id=res.short_question_id where res.routine_event_id=_event_id),'[]'::jsonb)
  ) into v_review;
  return v_review;
end;
$$;
revoke all on function public.get_routine_exam_answer_review(uuid) from public;
revoke all on function public.get_routine_exam_answer_review(uuid) from anon;
grant execute on function public.get_routine_exam_answer_review(uuid) to authenticated;
