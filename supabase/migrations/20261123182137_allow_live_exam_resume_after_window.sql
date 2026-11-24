CREATE OR REPLACE FUNCTION public.start_live_exam(_exam_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
DECLARE v_uid uuid:=auth.uid(); v_exam public.live_exams%rowtype; v_attempt public.live_exam_attempts%rowtype;
 v_questions jsonb; v_now timestamptz:=clock_timestamp(); v_deadline timestamptz;
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 SELECT * INTO v_exam FROM public.live_exams WHERE id=_exam_id AND status='published';
 IF NOT FOUND THEN RAISE EXCEPTION 'Live exam not found'; END IF;
 SELECT * INTO v_attempt FROM public.live_exam_attempts
 WHERE exam_id=_exam_id AND user_id=v_uid FOR UPDATE;
 IF NOT FOUND THEN
  IF v_now<v_exam.starts_at OR v_now>v_exam.ends_at THEN RAISE EXCEPTION 'পরীক্ষার নির্ধারিত সময় এখন নয়'; END IF;
  INSERT INTO public.live_exam_attempts(exam_id,user_id,total)
  SELECT _exam_id,v_uid,COALESCE(sum(points),0) FROM public.live_exam_questions WHERE exam_id=_exam_id
  ON CONFLICT(exam_id,user_id) DO NOTHING;
  SELECT * INTO v_attempt FROM public.live_exam_attempts WHERE exam_id=_exam_id AND user_id=v_uid FOR UPDATE;
 END IF;
 IF v_attempt.submitted_at IS NOT NULL THEN RAISE EXCEPTION 'এই পরীক্ষা ইতোমধ্যে Submit করা হয়েছে'; END IF;
 v_deadline:=v_attempt.started_at+make_interval(mins=>v_exam.duration_minutes);
 SELECT COALESCE(jsonb_agg(jsonb_build_object('id',q.id,'question',q.question,'options',q.options,
 'position',leq.position,'points',leq.points) ORDER BY leq.position),'[]'::jsonb)
 INTO v_questions FROM public.live_exam_questions leq JOIN public.mcq_questions q ON q.id=leq.question_id
 WHERE leq.exam_id=_exam_id;
 IF jsonb_array_length(v_questions)=0 THEN RAISE EXCEPTION 'পরীক্ষায় কোনো প্রশ্ন নেই'; END IF;
 RETURN jsonb_build_object('attempt_id',v_attempt.id,'exam_id',_exam_id,'title',v_exam.title,
 'duration_minutes',v_exam.duration_minutes,'negative_mark',v_exam.negative_mark,
 'started_at',v_attempt.started_at,'server_time',v_now,'deadline_at',v_deadline,
 'saved_answers',COALESCE(v_attempt.answers,'{}'::jsonb),'questions',v_questions);
END;$function$;
REVOKE ALL ON FUNCTION public.start_live_exam(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.start_live_exam(uuid) TO authenticated,service_role;