create or replace function public.clear_legacy_cq_solution()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if nullif(btrim(new.solution), '') is not null then
    insert into public.cq_question_answers (question_id, answer, updated_at)
    values (new.id, new.solution, now())
    on conflict (question_id) do update
      set answer = excluded.answer, updated_at = now();
  end if;
  new.solution := '';
  return new;
end;
$$;
