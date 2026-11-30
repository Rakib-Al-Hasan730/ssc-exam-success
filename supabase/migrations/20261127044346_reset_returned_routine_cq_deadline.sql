begin;
create or replace function public.reset_returned_routine_cq_deadline()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if old.status = 'returned' and new.status = 'draft' then
    new.created_at := now();
  end if;
  return new;
end;
$function$;

drop trigger if exists reset_returned_routine_cq_deadline on public.routine_cq_submissions;
create trigger reset_returned_routine_cq_deadline
before update on public.routine_cq_submissions
for each row
execute function public.reset_returned_routine_cq_deadline();
commit;
