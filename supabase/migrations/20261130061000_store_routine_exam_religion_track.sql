alter table public.routine_exam_attempts add column if not exists religion_track text;

create or replace function public.get_routine_exam_answer_review(_event_id uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_attempt_id uuid; v_track text; v_review jsonb;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  select a.id,a.religion_track into v_attempt_id,v_track from public.routine_exam_attempts a
  where a.routine_event_id=_event_id and a.user_id=v_uid and a.status in ('submitted','graded')
  order by a.created_at desc limit 1;
  if v_attempt_id is null then raise exception 'Submit this exam before viewing answer review'; end if;
  select jsonb_build_object(
    'mcq',coalesce((select jsonb_agg(jsonb_build_object('question_id',rem.question_id,'correct',ma.correct,'explanation',coalesce(mq.explanation,'')) order by rem.position)
      from public.routine_event_mcqs rem join public.mcq_questions mq on mq.id=rem.question_id left join public.mcq_answers ma on ma.question_id=rem.question_id
      where rem.routine_event_id=_event_id and (rem.religion_track is null or rem.religion_track=v_track)),'[]'::jsonb),
    'cq',coalesce((select jsonb_agg(jsonb_build_object('question_id',rec.cq_question_id,'answer',coalesce(cqa.answer,'')) order by rec.position)
      from public.routine_event_cqs rec left join public.cq_question_answers cqa on cqa.question_id=rec.cq_question_id
      where rec.routine_event_id=_event_id and (rec.religion_track is null or rec.religion_track=v_track)),'[]'::jsonb),
    'short',coalesce((select jsonb_agg(jsonb_build_object('question_id',res.short_question_id,'answer',coalesce(sqa.answer,'')) order by res.position)
      from public.routine_event_short_questions res left join public.short_question_answers sqa on sqa.question_id=res.short_question_id where res.routine_event_id=_event_id),'[]'::jsonb)
  ) into v_review;
  return v_review;
end;
$$;
revoke all on function public.get_routine_exam_answer_review(uuid) from public;
revoke all on function public.get_routine_exam_answer_review(uuid) from anon;
grant execute on function public.get_routine_exam_answer_review(uuid) to authenticated;
