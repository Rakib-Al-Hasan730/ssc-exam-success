-- Resume active timed attempts and prevent practice submissions from revealing live answer keys.
CREATE OR REPLACE FUNCTION public.start_timed_chapter_exam(_subject text,_chapter_id uuid,_duration_seconds integer DEFAULT 1800)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
DECLARE v_uid uuid:=auth.uid(); v_chapter public.chapters%rowtype; v_attempt public.exam_attempts%rowtype;
 v_questions jsonb; v_count integer; v_now timestamptz:=clock_timestamp(); v_deadline timestamptz;
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF _duration_seconds<60 OR _duration_seconds>14400 THEN RAISE EXCEPTION 'Duration must be between 1 and 240 minutes'; END IF;
 SELECT * INTO v_chapter FROM public.chapters WHERE id=_chapter_id AND subject=_subject;
 IF NOT FOUND THEN RAISE EXCEPTION 'Chapter not found for selected subject'; END IF;
 SELECT * INTO v_attempt FROM public.exam_attempts
 WHERE user_id=v_uid AND chapter_id=_chapter_id AND subject=_subject AND attempt_type='timed'
 AND submitted_at IS NULL AND started_at+make_interval(secs=>duration_seconds)>v_now
 ORDER BY started_at DESC LIMIT 1 FOR UPDATE;
 IF NOT FOUND THEN
  SELECT count(*) INTO v_count FROM public.mcq_questions q JOIN public.mcq_answers a ON a.question_id=q.id
  WHERE q.subject=_subject AND q.chapter_id=_chapter_id;
  IF v_count=0 OR v_count>500 THEN RAISE EXCEPTION 'No valid chapter questions found'; END IF;
  INSERT INTO public.exam_attempts(user_id,subject,chapter_id,attempt_type,started_at,duration_seconds,correct,incorrect,unanswered,total,details,answers)
  VALUES(v_uid,_subject,_chapter_id,'timed',v_now,_duration_seconds,0,0,v_count,v_count,'[]'::jsonb,'{}'::jsonb)
  RETURNING * INTO v_attempt;
 END IF;
 v_deadline:=v_attempt.started_at+make_interval(secs=>v_attempt.duration_seconds);
 SELECT jsonb_agg(jsonb_build_object('id',q.id,'question',q.question,'options',q.options) ORDER BY q.created_at,q.id)
 INTO v_questions FROM public.mcq_questions q JOIN public.mcq_answers a ON a.question_id=q.id
 WHERE q.subject=_subject AND q.chapter_id=_chapter_id;
 RETURN jsonb_build_object('attempt_id',v_attempt.id,'started_at',v_attempt.started_at,'server_time',v_now,
 'deadline_at',v_deadline,'duration_seconds',v_attempt.duration_seconds,
 'saved_answers',COALESCE(v_attempt.answers,'{}'::jsonb),'questions',v_questions);
END;$function$;
REVOKE ALL ON FUNCTION public.start_timed_chapter_exam(text,uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.start_timed_chapter_exam(text,uuid,integer) TO authenticated,service_role;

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
  WHERE leq.question_id=ANY(_question_ids) AND le.status='published' AND le.ends_at>v_now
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

CREATE OR REPLACE FUNCTION public.submit_mcq(_subject text,_answers jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
DECLARE v_uid uuid:=auth.uid(); v_id uuid; v_c integer:=0; v_w integer:=0; v_u integer:=0; v_details jsonb:='[]'::jsonb; r record; v_pick integer;
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF EXISTS(SELECT 1 FROM public.live_exam_questions leq JOIN public.live_exams le ON le.id=leq.exam_id
 JOIN public.mcq_questions q ON q.id=leq.question_id
 WHERE q.subject=_subject AND le.status='published' AND le.ends_at>now()) THEN
  RAISE EXCEPTION 'This subject contains questions reserved for an upcoming or active live exam';
 END IF;
 FOR r IN SELECT q.id,q.question,q.options,a.correct FROM public.mcq_questions q JOIN public.mcq_answers a ON a.question_id=q.id
 WHERE q.subject=_subject ORDER BY q.created_at LOOP
  v_pick:=(_answers->>(r.id::text))::integer;
  IF v_pick IS NULL THEN v_u:=v_u+1; ELSIF v_pick=r.correct THEN v_c:=v_c+1; ELSE v_w:=v_w+1; END IF;
  v_details:=v_details||jsonb_build_object('question',r.question,'options',to_jsonb(r.options),'correct',r.correct,'picked',v_pick);
 END LOOP;
 INSERT INTO public.exam_attempts(user_id,subject,attempt_type,correct,incorrect,unanswered,total,details,submitted_at)
 VALUES(v_uid,_subject,'practice',v_c,v_w,v_u,v_c+v_w+v_u,v_details,clock_timestamp()) RETURNING id INTO v_id;
 RETURN v_id;
END;$function$;
REVOKE ALL ON FUNCTION public.submit_mcq(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_mcq(text,jsonb) TO authenticated,service_role;
