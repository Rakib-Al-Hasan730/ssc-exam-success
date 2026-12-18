DO $do$
DECLARE
  v_def text;
BEGIN
  v_def := pg_get_functiondef('public.submit_live_exam(uuid,jsonb)'::regprocedure);
  v_def := replace(v_def,
    $old$'correct',correct,
 'picked',picked,'explanation',explanation,'points',points$old$,
    $new$'picked',picked,'points',points$new$);
  IF position($old$'correct',correct,
 'picked',picked,'explanation',explanation,'points',points$old$ in v_def) > 0
     OR position($new$'picked',picked,'points',points$new$ in v_def) = 0 THEN
    RAISE EXCEPTION 'Could not remove answer key fields from live exam attempt details';
  END IF;
  EXECUTE v_def;
END;
$do$;

UPDATE public.live_exam_attempts a
SET details = CASE
  WHEN jsonb_typeof(a.details) = 'array' THEN COALESCE((
    SELECT jsonb_agg(item - 'correct' - 'explanation' ORDER BY ord)
    FROM jsonb_array_elements(a.details) WITH ORDINALITY AS entry(item, ord)
  ), '[]'::jsonb)
  ELSE a.details
END
FROM public.live_exams e
WHERE e.id = a.exam_id
  AND a.details IS NOT NULL
  AND (NOT e.show_result OR e.ends_at > now());
