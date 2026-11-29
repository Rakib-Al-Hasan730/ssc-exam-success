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

    update public.cq_questions
    set solution = ''
    where id = new.id and solution <> '';
  end if;
  return new;
end;
$$;

drop trigger if exists clear_legacy_cq_solution_before_write on public.cq_questions;
drop trigger if exists clear_legacy_cq_solution_after_write on public.cq_questions;
create trigger clear_legacy_cq_solution_after_write
after insert or update of solution on public.cq_questions
for each row execute function public.clear_legacy_cq_solution();
