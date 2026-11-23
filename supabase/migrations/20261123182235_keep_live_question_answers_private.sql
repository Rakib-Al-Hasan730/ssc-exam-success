CREATE OR REPLACE FUNCTION public.check_practice_answer(_question_id uuid,_picked integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
DECLARE v_correct integer; v_explanation text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF _picked IS NULL OR _picked<0 OR _picked>3 THEN RAISE EXCEPTION 'Invalid option'; END IF;
 IF EXISTS(
  SELECT 1 FROM public.live_exam_questions leq JOIN public.live_exams le ON le.id=leq.exam_id
  WHERE leq.question_id=_question_id AND le.status='published'
   AND (le.starts_at>now() OR le.ends_at>now() OR EXISTS(
    SELECT 1 FROM public.live_exam_attempts a WHERE a.exam_id=le.id AND a.submitted_at IS NULL
     AND a.started_at+make_interval(mins=>le.duration_minutes)>now()
   ))
 ) THEN RAISE EXCEPTION 'This question is reserved for an upcoming or active live exam'; END IF;
 SELECT a.correct,q.explanation INTO v_correct,v_explanation FROM public.mcq_answers a
 JOIN public.mcq_questions q ON q.id=a.question_id WHERE a.question_id=_question_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Question answer unavailable'; END IF;
 RETURN jsonb_build_object('correct',v_correct,'is_correct',v_correct=_picked,'explanation',COALESCE(v_explanation,''));
END;$function$;
REVOKE ALL ON FUNCTION public.check_practice_answer(uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.check_practice_answer(uuid,integer) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.submit_practice_mcq(
 _subject text,_chapter_id uuid,_question_ids uuid[],_answers jsonb,_duration_seconds integer DEFAULT 0
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
DECLARE v_uid uuid:=auth.uid(); v_id uuid; v_correct integer:=0; v_wrong integer:=0; v_skip integer:=0;
 v_total integer:=0; v_details jsonb; v_now timestamptz:=clock_timestamp();
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF COALESCE(array_length(_question_ids,1),0)=0 OR array_length(_question_ids,1)>500 THEN RAISE EXCEPTION 'Invalid question list'; END IF;
 IF _duration_seconds<0 OR _duration_seconds>86400 THEN RAISE EXCEPTION 'Invalid duration'; END IF;
 IF EXISTS(
  SELECT 1 FROM public.live_exam_questions leq JOIN public.live_exams le ON le.id=leq.exam_id
  WHERE leq.question_id=ANY(_question_ids) AND le.status='published'
   AND (le.starts_at>v_now OR le.ends_at>v_now OR EXISTS(
    SELECT 1 FROM public.live_exam_attempts a WHERE a.exam_id=le.id AND a.submitted_at IS NULL
     AND a.started_at+make_interval(mins=>le.duration_minutes)>v_now
   ))
 ) THEN RAISE EXCEPTION 'One or more questions are reserved for an upcoming or active live exam'; END IF;
 WITH qset AS (
  SELECT q.id,q.question,q.options,q.explanation,a.correct,
   CASE WHEN COALESCE(_answers,'{}'::jsonb) ? q.id::text THEN (_answers->>q.id::text)::integer ELSE NULL END picked
  FROM public.mcq_questions q JOIN public.mcq_answers a ON a.question_id=q.id
  WHERE q.id=ANY(_question_ids) AND q.subject=_subject AND (_chapter_id IS NULL OR q.chapter_id=_chapter_id)
 ), stats AS (
  SELECT count(*)::integer total,count(*) FILTER(WHERE picked=correct)::integer correct,
   count(*) FILTER(WHERE picked IS NOT NULL AND picked<>correct)::integer wrong,
   count(*) FILTER(WHERE picked IS NULL)::integer skipped,
   COALESCE(jsonb_agg(jsonb_build_object('id',id,'question',question,'options',options,'correct',correct,'picked',picked,'explanation',explanation)
   ORDER BY array_position(_question_ids,id)),'[]'::jsonb) details FROM qset
 ) SELECT total,correct,wrong,skipped,details INTO v_total,v_correct,v_wrong,v_skip,v_details FROM stats;
 IF v_total=0 THEN RAISE EXCEPTION 'No valid questions found'; END IF;
 INSERT INTO public.exam_attempts(user_id,subject,chapter_id,attempt_type,duration_seconds,correct,incorrect,unanswered,total,details,submitted_at)
 VALUES(v_uid,_subject,_chapter_id,'practice',_duration_seconds,v_correct,v_wrong,v_skip,v_total,v_details,v_now)
 RETURNING id INTO v_id;
 RETURN v_id;
END;$function$;
REVOKE ALL ON FUNCTION public.submit_practice_mcq(text,uuid,uuid[],jsonb,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_practice_mcq(text,uuid,uuid[],jsonb,integer) TO authenticated,service_role;