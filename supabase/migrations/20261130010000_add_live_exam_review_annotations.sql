-- Persist teacher drawing annotations separately from the original student upload.
-- The existing admin-only UPDATE policy protects this column.
alter table public.routine_exam_written_files
  add column if not exists review_annotations jsonb not null default '[]'::jsonb;
