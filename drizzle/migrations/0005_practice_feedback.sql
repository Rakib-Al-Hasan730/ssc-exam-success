begin;
create or replace function public.check_practice_answer(_question_id uuid, _picked integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare _correct integer; _explanation text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if _picked < 0 or _picked > 3 then raise exception 'Invalid option'; end if;
  select a.correct, q.explanation into _correct, _explanation
  from public.mcq_answers a join public.mcq_questions q on q.id = a.question_id
  where a.question_id = _question_id;
  if not found then raise exception 'Answer unavailable'; end if;
  return jsonb_build_object('correct',_correct,'is_correct',_picked = _correct,'explanation',coalesce(_explanation,''));
end;
$$;
revoke execute on function public.check_practice_answer(uuid, integer) from anon, public;
grant execute on function public.check_practice_answer(uuid, integer) to authenticated;
commit;
