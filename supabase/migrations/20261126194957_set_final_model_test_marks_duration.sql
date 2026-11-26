-- Final Model Test: use board-pattern timing and marks.
-- ICT is the exception (50 marks / 120 minutes); other SSC subjects use 100 marks / 180 minutes.
UPDATE public.routine_events
SET duration_minutes = CASE WHEN subject = 'ict' THEN 120 ELSE 180 END,
    total_marks = CASE WHEN subject = 'ict' THEN 50 ELSE 100 END,
    updated_at = now()
WHERE stage = 3;
