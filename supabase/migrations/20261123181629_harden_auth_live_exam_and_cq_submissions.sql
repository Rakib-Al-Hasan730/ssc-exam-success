-- Harden student onboarding, exam answer access, live exam recovery and CQ grading.
-- All changes are additive or replace existing function definitions; no user data is deleted.
ALTER TABLE public.live_exam_attempts ADD COLUMN IF NOT EXISTS answers jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.cq_submissions
 ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending',
 ADD COLUMN IF NOT EXISTS marks numeric(5,2),
 ADD COLUMN IF NOT EXISTS feedback text NOT NULL DEFAULT '';
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='cq_submissions_status_check') THEN
  ALTER TABLE public.cq_submissions ADD CONSTRAINT cq_submissions_status_check CHECK(status IN ('pending','graded'));
 END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='cq_submissions_marks_check') THEN
  ALTER TABLE public.cq_submissions ADD CONSTRAINT cq_submissions_marks_check CHECK(marks IS NULL OR (marks>=0 AND marks<=100));
 END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='cq_submissions' AND policyname='admin grade cq submissions') THEN
  CREATE POLICY "admin grade cq submissions" ON public.cq_submissions FOR UPDATE TO authenticated
  USING(public.has_role(auth.uid(),'admin'::public.app_role))
  WITH CHECK(public.has_role(auth.uid(),'admin'::public.app_role));
 END IF;
END $$;
UPDATE storage.buckets SET file_size_limit=10485760,
 allowed_mime_types=ARRAY['image/jpeg','image/png','image/webp','application/pdf']::text[] WHERE id='cq-answers';

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
 INSERT INTO public.profiles(id,full_name,mobile,school,student_group,student_id)
 VALUES(NEW.id,COALESCE(NEW.raw_user_meta_data->>'full_name',''),COALESCE(NEW.raw_user_meta_data->>'mobile',''),
 COALESCE(NEW.raw_user_meta_data->>'school',''),COALESCE(NEW.raw_user_meta_data->>'student_group',''),
 NULLIF(NEW.raw_user_meta_data->>'student_id',''));
 INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'student') ON CONFLICT DO NOTHING;
 RETURN NEW;
END;$function$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid,_role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
 SELECT auth.uid() IS NOT NULL AND _user_id=auth.uid()
 AND EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role=_role);
$function$;
REVOKE ALL ON FUNCTION public.has_role(uuid,public.app_role) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;
REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.rls_auto_enable() TO service_role;

CREATE OR REPLACE FUNCTION public.check_practice_answer(_question_id uuid,_picked integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
DECLARE v_correct integer; v_explanation text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF _picked IS NULL OR _picked<0 OR _picked>3 THEN RAISE EXCEPTION 'Invalid option'; END IF;
 IF EXISTS(SELECT 1 FROM public.live_exam_questions leq JOIN public.live_exams le ON le.id=leq.exam_id
 WHERE leq.question_id=_question_id AND le.status='published' AND le.ends_at>now()) THEN
  RAISE EXCEPTION 'This question is reserved for an upcoming or active live exam';
 END IF;
 SELECT a.correct,q.explanation INTO v_correct,v_explanation FROM public.mcq_answers a
 JOIN public.mcq_questions q ON q.id=a.question_id WHERE a.question_id=_question_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Question answer unavailable'; END IF;
 RETURN jsonb_build_object('correct',v_correct,'is_correct',v_correct=_picked,'explanation',COALESCE(v_explanation,''));
END;$function$;
REVOKE ALL ON FUNCTION public.check_practice_answer(uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.check_practice_answer(uuid,integer) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.start_live_exam(_exam_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
DECLARE v_uid uuid:=auth.uid(); v_exam public.live_exams%rowtype; v_attempt public.live_exam_attempts%rowtype; v_questions jsonb;
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 SELECT * INTO v_exam FROM public.live_exams WHERE id=_exam_id AND status='published';
 IF NOT FOUND THEN RAISE EXCEPTION 'Live exam not found'; END IF;
 IF now()<v_exam.starts_at OR now()>v_exam.ends_at THEN RAISE EXCEPTION 'পরীক্ষার নির্ধারিত সময় এখন নয়'; END IF;
 INSERT INTO public.live_exam_attempts(exam_id,user_id,total)
 SELECT _exam_id,v_uid,COALESCE(sum(points),0) FROM public.live_exam_questions WHERE exam_id=_exam_id
 ON CONFLICT(exam_id,user_id) DO NOTHING;
 SELECT * INTO v_attempt FROM public.live_exam_attempts WHERE exam_id=_exam_id AND user_id=v_uid;
 IF v_attempt.submitted_at IS NOT NULL THEN RAISE EXCEPTION 'এই পরীক্ষা ইতোমধ্যে Submit করা হয়েছে'; END IF;
 IF now()>v_attempt.started_at+make_interval(mins=>v_exam.duration_minutes) THEN RAISE EXCEPTION 'পরীক্ষার সময় শেষ হয়ে গেছে'; END IF;
 SELECT COALESCE(jsonb_agg(jsonb_build_object('id',q.id,'question',q.question,'options',q.options,'position',leq.position,'points',leq.points) ORDER BY leq.position),'[]'::jsonb)
 INTO v_questions FROM public.live_exam_questions leq JOIN public.mcq_questions q ON q.id=leq.question_id WHERE leq.exam_id=_exam_id;
 IF jsonb_array_length(v_questions)=0 THEN RAISE EXCEPTION 'পরীক্ষায় কোনো প্রশ্ন নেই'; END IF;
 RETURN jsonb_build_object('attempt_id',v_attempt.id,'exam_id',_exam_id,'title',v_exam.title,'duration_minutes',v_exam.duration_minutes,
 'negative_mark',v_exam.negative_mark,'started_at',v_attempt.started_at,'questions',v_questions);
END;$function$;
REVOKE ALL ON FUNCTION public.start_live_exam(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.start_live_exam(uuid) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.save_live_exam_answers(_attempt_id uuid,_answers jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
DECLARE v_attempt public.live_exam_attempts%rowtype; v_duration integer;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF jsonb_typeof(COALESCE(_answers,'{}'::jsonb))<>'object' THEN RAISE EXCEPTION 'Answers must be a JSON object'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_each_text(COALESCE(_answers,'{}'::jsonb)) AS item(key,value)
 WHERE item.key !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR item.value !~ '^[0-3]$')
 THEN RAISE EXCEPTION 'Invalid answer payload'; END IF;
 SELECT * INTO v_attempt FROM public.live_exam_attempts WHERE id=_attempt_id AND user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Exam attempt not found'; END IF;
 SELECT duration_minutes INTO v_duration FROM public.live_exams WHERE id=v_attempt.exam_id;
 IF v_attempt.submitted_at IS NOT NULL THEN RAISE EXCEPTION 'Already submitted'; END IF;
 IF clock_timestamp()>v_attempt.started_at+make_interval(mins=>v_duration) THEN RAISE EXCEPTION 'Exam time has expired'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_object_keys(COALESCE(_answers,'{}'::jsonb)) AS k(key)
 WHERE NOT EXISTS(SELECT 1 FROM public.live_exam_questions leq WHERE leq.exam_id=v_attempt.exam_id AND leq.question_id::text=k.key))
 THEN RAISE EXCEPTION 'Answer contains a question outside this exam'; END IF;
 UPDATE public.live_exam_attempts SET answers=COALESCE(_answers,'{}'::jsonb)
 WHERE id=_attempt_id AND user_id=auth.uid() AND submitted_at IS NULL;
END;$function$;
REVOKE ALL ON FUNCTION public.save_live_exam_answers(uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_live_exam_answers(uuid,jsonb) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.submit_live_exam(_attempt_id uuid,_answers jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
DECLARE v_uid uuid:=auth.uid(); v_attempt public.live_exam_attempts%rowtype; v_exam public.live_exams%rowtype;
 v_correct integer; v_wrong integer; v_skip integer; v_total numeric; v_score numeric; v_details jsonb; v_id uuid; v_effective jsonb;
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 SELECT * INTO v_attempt FROM public.live_exam_attempts WHERE id=_attempt_id AND user_id=v_uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Exam attempt not found'; END IF;
 IF v_attempt.submitted_at IS NOT NULL THEN RAISE EXCEPTION 'Already submitted'; END IF;
 SELECT * INTO v_exam FROM public.live_exams WHERE id=v_attempt.exam_id;
 IF now()>v_attempt.started_at+make_interval(mins=>v_exam.duration_minutes) THEN v_effective:=COALESCE(v_attempt.answers,'{}'::jsonb);
 ELSE v_effective:=COALESCE(_answers,'{}'::jsonb); END IF;
 WITH qset AS (
  SELECT q.id,q.question,q.options,q.explanation,a.correct,leq.points,
  CASE WHEN v_effective ? q.id::text THEN (v_effective->>q.id::text)::integer ELSE NULL END picked
  FROM public.live_exam_questions leq JOIN public.mcq_questions q ON q.id=leq.question_id
  JOIN public.mcq_answers a ON a.question_id=q.id WHERE leq.exam_id=v_attempt.exam_id
 ), stats AS (
  SELECT count(*) FILTER(WHERE picked=correct)::integer correct,count(*) FILTER(WHERE picked IS NOT NULL AND picked<>correct)::integer wrong,
  count(*) FILTER(WHERE picked IS NULL)::integer skipped,COALESCE(sum(points),0) total,
  COALESCE(sum(CASE WHEN picked=correct THEN points WHEN picked IS NOT NULL THEN -v_exam.negative_mark ELSE 0 END),0) score,
  COALESCE(jsonb_agg(jsonb_build_object('id',id,'question',question,'options',options,'correct',correct,'picked',picked,'explanation',explanation,'points',points) ORDER BY id),'[]'::jsonb) details
  FROM qset
 ) SELECT correct,wrong,skipped,total,score,details INTO v_correct,v_wrong,v_skip,v_total,v_score,v_details FROM stats;
 v_score:=greatest(0,v_score);
 UPDATE public.live_exam_attempts SET submitted_at=now(),answers=v_effective,correct=v_correct,incorrect=v_wrong,
 unanswered=v_skip,total=v_total,score=v_score,details=v_details WHERE id=_attempt_id RETURNING id INTO v_id;
 RETURN v_id;
END;$function$;
REVOKE ALL ON FUNCTION public.submit_live_exam(uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_live_exam(uuid,jsonb) TO authenticated,service_role;