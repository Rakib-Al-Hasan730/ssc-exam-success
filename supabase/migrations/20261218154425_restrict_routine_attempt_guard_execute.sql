-- This function is invoked by a database trigger, not directly by browser clients.
-- Keep execution available to database owners while removing exposed API execution.
REVOKE EXECUTE ON FUNCTION public.guard_routine_exam_attempt_window() FROM PUBLIC, anon, authenticated;
