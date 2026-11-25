-- Student-safe public leaderboard for completed live exams.
-- Preserve the existing JSONB RPC signature while removing all personal data.

ALTER TABLE public.live_exams
  ALTER COLUMN show_result SET DEFAULT false;

CREATE INDEX IF NOT EXISTS live_exam_attempts_leaderboard_idx
  ON public.live_exam_attempts (exam_id, score DESC)
  WHERE submitted_at IS NOT NULL;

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
        'rank', p.place,
        'student_name', 'Student ' || lpad(p.candidate_number::text, 2, '0'),
        'score', p.score,
        'total', p.total,
        'is_me', p.user_id = v_uid
      )
      ORDER BY p.score DESC, p.candidate_number ASC
    ),
    '[]'::jsonb
  )
  INTO v_rows
  FROM (
    SELECT
      a.user_id,
      a.score,
      a.total,
      rank() OVER (ORDER BY a.score DESC)::bigint AS place,
      row_number() OVER (
        ORDER BY md5(a.exam_id::text || ':' || a.user_id::text)
      )::bigint AS candidate_number
    FROM public.live_exam_attempts AS a
    WHERE a.exam_id = _exam_id
      AND a.submitted_at IS NOT NULL
  ) AS p;

  RETURN v_rows;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_live_exam_leaderboard(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_live_exam_leaderboard(uuid) TO authenticated;
