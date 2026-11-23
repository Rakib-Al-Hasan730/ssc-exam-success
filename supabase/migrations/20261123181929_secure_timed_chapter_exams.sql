-- Secure chapter timed exams and preserve the live-exam autosave fixes.
-- Additive schema changes only.
ALTER TABLE public.exam_attempts
  ADD COLUMN IF NOT EXISTS attempt_type text NOT NULL DEFAULT 'practice',
  ADD COLUMN IF NOT EXISTS chapter_id uuid,
  ADD COLUMN IF NOT EXISTS started_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS duration_seconds integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS submitted_at timestamptz,
  ADD COLUMN IF NOT EXISTS answers jsonb NOT NULL DEFAULT '{}'::jsonb;

DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='exam_attempts_chapter_id_fkey') THEN
  ALTER TABLE public.exam_attempts ADD CONSTRAINT exam_attempts_chapter_id_fkey
   FOREIGN KEY(chapter_id) REFERENCES public.chapters(id) ON DELETE SET NULL;
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='exam_attempts_attempt_type_check') THEN
  ALTER TABLE public.exam_attempts ADD CONSTRAINT exam_attempts_attempt_type_check
   CHECK(attempt_type IN ('practice','timed'));
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='exam_attempts_duration_check') THEN
  ALTER TABLE public.exam_attempts ADD CONSTRAINT exam_attempts_duration_check
   CHECK(duration_seconds BETWEEN 0 AND 86400);
 END IF;
END $$;

CREATE OR REPLACE FUNCTION public.start_timed_chapter_exam(
 _subject text, _chapter_id uuid, _duration_seconds integer DEFAULT 1800
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
DECLARE v_uid uuid:=auth.uid(); v_chapter public.chapters%rowtype; v_attempt public.exam_attempts%rowtype; v_questions jsonb; v_count integer; v_now timestamptz:=clock_timestamp();
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF _duration_seconds<60 OR _duration_seconds>14400 THEN RAISE EXCEPTION 'Duration must be between 1 and 240 minutes'; END IF;
 SELECT * INTO v_chapter FROM public.chapters WHERE id=_chapter_id AND subject=_subject;
 IF NOT FOUND THEN RAISE EXCEPTION 'Chapter not found for selected subject'; END IF;
 SELECT count(*) INTO v_count FROM public.mcq_questions q JOIN public.mcq_answers a ON a.question_id=q.id
 WHERE q.subject=_subject AND q.chapter_id=_chapter_id;
 IF v_count=0 OR v_count>500 THEN RAISE EXCEPTION 'No valid chapter questions found'; END IF;
 INSERT INTO public.exam_attempts(user_id,subject,chapter_id,attempt_type,started_at,duration_seconds,correct,incorrect,unanswered,total,details,answers)
 VALUES(v_uid,_subject,_chapter_id,'timed',v_now,_duration_seconds,0,0,v_count,v_count,'[]'::jsonb,'{}'::jsonb)
 RETURNING * INTO v_attempt;
 SELECT jsonb_agg(jsonb_build_object('id',q.id,'question',q.question,'options',q.options) ORDER BY q.created_at,q.id)
 INTO v_questions FROM public.mcq_questions q JOIN public.mcq_answers a ON a.question_id=q.id
 WHERE q.subject=_subject AND q.chapter_id=_chapter_id;
 RETURN jsonb_build_object('attempt_id',v_attempt.id,'started_at',v_now,'server_time',v_now,
 'deadline_at',v_now+make_interval(secs=>_duration_seconds),'duration_seconds',_duration_seconds,'questions',v_questions);
END;$function$;
REVOKE ALL ON FUNCTION public.start_timed_chapter_exam(text,uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.start_timed_chapter_exam(text,uuid,integer) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.save_timed_chapter_answers(_attempt_id uuid,_answers jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
DECLARE v_attempt public.exam_attempts%rowtype;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF jsonb_typeof(COALESCE(_answers,'{}'::jsonb))<>'object' OR EXISTS(
  SELECT 1 FROM jsonb_each_text(COALESCE(_answers,'{}'::jsonb)) AS item(key,value)
  WHERE item.value !~ '^[0-3]$'
 ) THEN RAISE EXCEPTION 'Invalid answer payload'; END IF;
 SELECT * INTO v_attempt FROM public.exam_attempts WHERE id=_attempt_id AND user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND OR v_attempt.attempt_type<>'timed' THEN RAISE EXCEPTION 'Timed attempt not found'; END IF;
 IF v_attempt.submitted_at IS NOT NULL THEN RAISE EXCEPTION 'Already submitted'; END IF;
 IF clock_timestamp()>v_attempt.started_at+make_interval(secs=>v_attempt.duration_seconds) THEN RAISE EXCEPTION 'Exam time has expired'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_object_keys(COALESCE(_answers,'{}'::jsonb)) AS k(key)
  WHERE NOT EXISTS(SELECT 1 FROM public.mcq_questions q WHERE q.id::text=k.key AND q.chapter_id=v_attempt.chapter_id AND q.subject=v_attempt.subject))
 THEN RAISE EXCEPTION 'Answer contains a question outside this chapter'; END IF;
 UPDATE public.exam_attempts SET answers=COALESCE(_answers,'{}'::jsonb)
 WHERE id=_attempt_id AND user_id=auth.uid() AND submitted_at IS NULL;
END;$function$;
REVOKE ALL ON FUNCTION public.save_timed_chapter_answers(uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_timed_chapter_answers(uuid,jsonb) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.submit_timed_chapter_exam(_attempt_id uuid,_answers jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
DECLARE v_attempt public.exam_attempts%rowtype; v_effective jsonb; v_now timestamptz:=clock_timestamp(); v_id uuid;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 SELECT * INTO v_attempt FROM public.exam_attempts WHERE id=_attempt_id AND user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND OR v_attempt.attempt_type<>'timed' THEN RAISE EXCEPTION 'Timed attempt not found'; END IF;
 IF v_attempt.submitted_at IS NOT NULL THEN RAISE EXCEPTION 'Already submitted'; END IF;
 IF v_now>=v_attempt.started_at+make_interval(secs=>v_attempt.duration_seconds) THEN
  v_effective:=COALESCE(v_attempt.answers,'{}'::jsonb);
 ELSE v_effective:=COALESCE(_answers,'{}'::jsonb); END IF;
 IF jsonb_typeof(v_effective)<>'object' OR EXISTS(
  SELECT 1 FROM jsonb_each_text(v_effective) AS item(key,value) WHERE item.value !~ '^[0-3]$'
 ) THEN RAISE EXCEPTION 'Invalid answer payload'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_object_keys(v_effective) AS k(key)
  WHERE NOT EXISTS(SELECT 1 FROM public.mcq_questions q WHERE q.id::text=k.key AND q.chapter_id=v_attempt.chapter_id AND q.subject=v_attempt.subject))
 THEN RAISE EXCEPTION 'Answer contains a question outside this chapter'; END IF;
 WITH qset AS (
  SELECT q.id,q.question,q.options,q.explanation,a.correct,
   CASE WHEN v_effective ? q.id::text THEN (v_effective->>q.id::text)::integer ELSE NULL END picked
  FROM public.mcq_questions q JOIN public.mcq_answers a ON a.question_id=q.id
  WHERE q.chapter_id=v_attempt.chapter_id AND q.subject=v_attempt.subject
 ), stats AS (
  SELECT count(*) FILTER(WHERE picked=correct)::integer correct,
   count(*) FILTER(WHERE picked IS NOT NULL AND picked<>correct)::integer wrong,
   count(*) FILTER(WHERE picked IS NULL)::integer skipped,
   count(*)::integer total,
   COALESCE(jsonb_agg(jsonb_build_object('id',id,'question',question,'options',options,'correct',correct,'picked',picked,'explanation',explanation) ORDER BY id),'[]'::jsonb) details
  FROM qset
 )
 UPDATE public.exam_attempts e SET
  answers=v_effective,
  correct=s.correct, incorrect=s.wrong, unanswered=s.skipped,total=s.total,details=s.details,
  submitted_at=v_now
 FROM stats s
 WHERE e.id=_attempt_id AND e.user_id=auth.uid()
 RETURNING e.id INTO v_id;
 IF v_id IS NULL THEN RAISE EXCEPTION 'Could not submit timed exam'; END IF;
 RETURN v_id;
END;$function$;
REVOKE ALL ON FUNCTION public.submit_timed_chapter_exam(uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_timed_chapter_exam(uuid,jsonb) TO authenticated,service_role;
