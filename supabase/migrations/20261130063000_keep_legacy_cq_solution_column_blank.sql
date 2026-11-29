alter table public.cq_questions
  add column if not exists solution text not null default '';

update public.cq_questions set solution = '';

create or replace function public.clear_legacy_cq_solution()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.solution := '';
  return new;
end;
$$;

drop trigger if exists clear_legacy_cq_solution_before_write on public.cq_questions;
create trigger clear_legacy_cq_solution_before_write
before insert or update of solution on public.cq_questions
for each row execute function public.clear_legacy_cq_solution();
