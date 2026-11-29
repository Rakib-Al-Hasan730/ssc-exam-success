-- Enable the existing owner/admin RLS UPDATE policies for authenticated users.
-- RLS continues to restrict Students to their own active attempts and Admins to grading.
grant update on table public.routine_exam_attempts to authenticated;
