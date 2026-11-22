begin;

-- Allow a student who has already started to resume after the lobby window closes.
create or replace function public.start_live_exam(_exam_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _exam public.live_exams%rowtype;
  _attempt public.live_exam_attempts%rowtype;
  _paper jsonb;
begin
  if _uid is null then raise exception 'Not signed in'; end if;
  select * into _exam from public.live_exams where id = _exam_id and status = 'published';
  if not found then raise exception 'Exam is not available'; end if;

  select * into _attempt from public.live_exam_attempts
    where exam_id = _exam_id and user_id = _uid;

  if not found then
    if now() < _exam.starts_at or now() > _exam.ends_at then
      raise exception 'Exam is outside its scheduled time';
    end if;
    insert into public.live_exam_attempts(exam_id,user_id)
      values (_exam_id,_uid) on conflict (exam_id,user_id) do nothing;
    select * into _attempt from public.live_exam_attempts
      where exam_id = _exam_id and user_id = _uid;
  end if;

  if _attempt.submitted_at is not null then raise exception 'You have already submitted this exam'; end if;
  if now() > _attempt.started_at + make_interval(mins => _exam.duration_minutes) then
    raise exception 'Your exam time has expired';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',q.id,'question',q.question,'options',to_jsonb(q.options),'position',leq.position,'points',leq.points
  ) order by md5(q.id::text || _uid::text)),'[]'::jsonb)
  into _paper
  from public.live_exam_questions leq
  join public.mcq_questions q on q.id = leq.question_id
  where leq.exam_id = _exam_id;
  if jsonb_array_length(_paper) = 0 then raise exception 'This exam has no questions'; end if;

  return jsonb_build_object(
    'attempt_id',_attempt.id,'exam_id',_exam.id,'title',_exam.title,
    'duration_minutes',_exam.duration_minutes,'negative_mark',_exam.negative_mark,
    'started_at',_attempt.started_at,'questions',_paper
  );
end;
$$;

-- Ignore late client answers if the server-side deadline has passed by more than 5 seconds.
create or replace function public.submit_live_exam(_attempt_id uuid, _answers jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _attempt public.live_exam_attempts%rowtype;
  _exam public.live_exams%rowtype;
  _c int := 0; _w int := 0; _u int := 0;
  _score numeric(8,2) := 0; _total numeric(8,2) := 0;
  _details jsonb := '[]'::jsonb; _r record; _pick int;
begin
  if _uid is null then raise exception 'Not signed in'; end if;
  select * into _attempt from public.live_exam_attempts
    where id = _attempt_id and user_id = _uid for update;
  if not found then raise exception 'Exam attempt not found'; end if;
  if _attempt.submitted_at is not null then raise exception 'Exam already submitted'; end if;
  select * into _exam from public.live_exams where id = _attempt.exam_id;
  if now() > _attempt.started_at + make_interval(mins => _exam.duration_minutes) + interval '5 seconds' then
    _answers := '{}'::jsonb;
  end if;

  for _r in
    select q.id,q.question,q.options,a.correct,leq.points
    from public.live_exam_questions leq
    join public.mcq_questions q on q.id = leq.question_id
    join public.mcq_answers a on a.question_id = q.id
    where leq.exam_id = _exam.id order by md5(q.id::text || _uid::text)
  loop
    _pick := nullif(_answers->>(_r.id::text), '')::int;
    _total := _total + _r.points;
    if _pick is null then _u := _u + 1;
    elsif _pick = _r.correct then _c := _c + 1; _score := _score + _r.points;
    else _w := _w + 1; _score := _score - (_exam.negative_mark * _r.points); end if;
    _details := _details || jsonb_build_object(
      'id',_r.id,'question',_r.question,'options',to_jsonb(_r.options),
      'correct',_r.correct,'picked',_pick,'points',_r.points
    );
  end loop;
  update public.live_exam_attempts set submitted_at = now(), correct = _c, incorrect = _w,
    unanswered = _u, score = greatest(_score,0), total = _total, details = _details
  where id = _attempt_id;
  return _attempt_id;
end;
$$;

commit;
