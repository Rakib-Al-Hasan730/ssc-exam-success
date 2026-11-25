-- Live exam attempts are private student data; only authenticated users
-- with the matching RLS policy (and admins) may read them.
REVOKE ALL ON TABLE public.live_exam_attempts FROM anon;
