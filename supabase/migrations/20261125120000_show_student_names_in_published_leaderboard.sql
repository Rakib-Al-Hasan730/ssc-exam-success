-- Show real student names only after an admin publishes a completed live-exam leaderboard.
-- The RPC remains authenticated-only and exposes no email, phone, or user ID.

CREATE OR REPLACE FUNCTION public.get_live_exam_leaderboard(_exam_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_ends_at timestamptz;
  v_show_result boolean;
  v_rows jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT e.ends_at, e.show_result
    INTO v_ends_at, v_show_result
  FROM public.live_exams AS e
  WHERE e.id = _exam_id
    AND e.status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Live exam not found';
  END IF;

  IF NOT COALESCE(v_show_result, false) OR now() < v_ends_at THEN
    RAISE EXCEPTION 'Leaderboard is not published yet';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'rank', ranked.place,
        'student_name', COALESCE(NULLIF(BTRIM(profile.full_name), ''), 'Student'),
        'score', ranked.score,
        'total', ranked.total,
        'is_me', ranked.user_id = v_uid
      )
      ORDER BY ranked.score DESC, ranked.tie_breaker ASC
    ),
    '[]'::jsonb
  )
  INTO v_rows
  FROM (
    SELECT
      a.user_id,
      a.score,
      a.total,
      a.exam_id,
      rank() OVER (ORDER BY a.score DESC)::bigint AS place,
      md5(a.exam_id::text || ':' || a.user_id::text) AS tie_breaker
    FROM public.live_exam_attempts AS a
    WHERE a.exam_id = _exam_id
      AND a.submitted_at IS NOT NULL
  ) AS ranked
  LEFT JOIN public.profiles AS profile
    ON profile.id = ranked.user_id;

  RETURN v_rows;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_live_exam_leaderboard(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_live_exam_leaderboard(uuid) TO authenticated;
