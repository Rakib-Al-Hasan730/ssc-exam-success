-- Cover every new foreign key with a leading-column index for predictable delete/join performance.
create index if not exists cq_question_media_question_id_idx on public.cq_question_media(cq_question_id);
create index if not exists cq_question_media_created_by_idx on public.cq_question_media(created_by);
create index if not exists exam_programs_created_by_idx on public.exam_programs(created_by);
create index if not exists routine_cq_submission_files_submission_id_idx on public.routine_cq_submission_files(submission_id);
create index if not exists routine_cq_submissions_cq_question_id_idx on public.routine_cq_submissions(cq_question_id);
create index if not exists routine_cq_submissions_graded_by_idx on public.routine_cq_submissions(graded_by);
create index if not exists routine_event_cqs_cq_question_id_idx on public.routine_event_cqs(cq_question_id);
create index if not exists routine_event_mcqs_question_id_idx on public.routine_event_mcqs(question_id);
