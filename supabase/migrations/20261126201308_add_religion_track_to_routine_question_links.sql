ALTER TABLE public.routine_event_mcqs
  ADD COLUMN IF NOT EXISTS religion_track text;
ALTER TABLE public.routine_event_cqs
  ADD COLUMN IF NOT EXISTS religion_track text;

ALTER TABLE public.routine_event_mcqs
  DROP CONSTRAINT IF EXISTS routine_event_mcqs_religion_track_check;
ALTER TABLE public.routine_event_mcqs
  ADD CONSTRAINT routine_event_mcqs_religion_track_check
  CHECK (religion_track IS NULL OR religion_track IN ('islam','hinduism','buddhism','christianity'));

ALTER TABLE public.routine_event_cqs
  DROP CONSTRAINT IF EXISTS routine_event_cqs_religion_track_check;
ALTER TABLE public.routine_event_cqs
  ADD CONSTRAINT routine_event_cqs_religion_track_check
  CHECK (religion_track IS NULL OR religion_track IN ('islam','hinduism','buddhism','christianity'));

CREATE INDEX IF NOT EXISTS routine_event_mcqs_event_track_idx
  ON public.routine_event_mcqs(routine_event_id,religion_track,position);
CREATE INDEX IF NOT EXISTS routine_event_cqs_event_track_idx
  ON public.routine_event_cqs(routine_event_id,religion_track,position);
