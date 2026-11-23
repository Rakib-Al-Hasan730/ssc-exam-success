-- One-time first-admin bootstrap.
-- Run only after the intended administrator has registered and verified their
-- Bangladesh mobile number with Supabase SMS OTP.
-- Replace the placeholder with that account's normalized +8801XXXXXXXXX phone.
-- Run manually in the Supabase SQL Editor after taking a backup.

DO $bootstrap$
DECLARE
  v_verified_phone text := '+8801XXXXXXXXX';
  v_user_id uuid;
BEGIN
  IF v_verified_phone !~ '^\+8801[3-9][0-9]{8}$' OR v_verified_phone = '+8801XXXXXXXXX' THEN
    RAISE EXCEPTION 'Replace v_verified_phone with the real verified +880 mobile number';
  END IF;

  SELECT id INTO v_user_id
  FROM auth.users
  WHERE phone = v_verified_phone
    AND phone_confirmed_at IS NOT NULL;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No account with this verified phone number was found';
  END IF;

  IF EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'An admin already exists; refusing to create another first admin';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'admin'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;
END;
$bootstrap$;
