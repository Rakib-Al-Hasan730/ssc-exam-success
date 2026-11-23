-- Roll back only the one-time first-admin grant.
-- Replace the placeholder with the same normalized verified phone number.
-- This removes the admin role but intentionally preserves the student's role.

DO $rollback$
DECLARE
  v_verified_phone text := '+8801XXXXXXXXX';
  v_user_id uuid;
BEGIN
  IF v_verified_phone !~ '^\+8801[3-9][0-9]{8}$' OR v_verified_phone = '+8801XXXXXXXXX' THEN
    RAISE EXCEPTION 'Replace v_verified_phone with the same verified +880 mobile number';
  END IF;

  SELECT id INTO v_user_id
  FROM auth.users
  WHERE phone = v_verified_phone;

  IF v_user_id IS NOT NULL THEN
    DELETE FROM public.user_roles
    WHERE user_id = v_user_id
      AND role = 'admin'::public.app_role;
  END IF;
END;
$rollback$;
