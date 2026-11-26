-- Synthetic CQ/MCQ fixtures for local integration only.
insert into public.cq_questions(id,subject,stem,parts) values
('11111111-1111-1111-1111-111111111111','bangla','CI-only উদ্দীপক: একটি পরীক্ষামূলক CQ প্রশ্ন।',
 array['ক অংশের সংক্ষিপ্ত প্রশ্ন','খ অংশের ব্যাখ্যামূলক প্রশ্ন','গ অংশের প্রয়োগমূলক প্রশ্ন','ঘ অংশের উচ্চতর দক্ষতার প্রশ্ন']),
('22222222-2222-2222-2222-222222222222','bangla','CI-only Storage policy উদ্দীপক।',
 array['ক অংশ','খ অংশ','গ অংশ','ঘ অংশ']),
('33333333-3333-3333-3333-333333333333','bangla','CI-only submitted-file policy উদ্দীপক।',
 array['ক অংশ','খ অংশ','গ অংশ','ঘ অংশ'])
on conflict(id) do nothing;

insert into public.routine_event_cqs(routine_event_id,cq_question_id,position)
select id,'11111111-1111-1111-1111-111111111111'::uuid,0 from public.routine_events
where stage=1 and sequence_no=1 on conflict(routine_event_id,cq_question_id) do nothing;
insert into public.routine_event_cqs(routine_event_id,cq_question_id,position)
select id,'22222222-2222-2222-2222-222222222222'::uuid,1 from public.routine_events
where stage=1 and sequence_no=1 on conflict(routine_event_id,cq_question_id) do nothing;
insert into public.routine_event_cqs(routine_event_id,cq_question_id,position)
select id,'33333333-3333-3333-3333-333333333333'::uuid,2 from public.routine_events
where stage=1 and sequence_no=1 on conflict(routine_event_id,cq_question_id) do nothing;

insert into public.mcq_questions(id,subject,question,options,explanation,set_name)
select ('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid,'bangla',
 'CI Booster Question '||n,array['Option A','Option B','Option C','Option D'],'CI-only explanation','CI Booster'
from generate_series(1,50) n on conflict(id) do nothing;
insert into public.mcq_answers(question_id,correct)
select ('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid,0
from generate_series(1,50) n on conflict(question_id) do nothing;
insert into public.routine_event_mcqs(routine_event_id,question_id,position)
select e.id,('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid,n-1
from public.routine_events e cross join generate_series(1,50) n
where e.stage=2 and e.sequence_no=1 on conflict(routine_event_id,question_id) do nothing;
