-- Permit Admins to attach private PDF source sheets alongside images for UDVASH CQ questions.
-- Existing bucket privacy, 10 MB object limit, and RLS policies remain unchanged.
begin;

update storage.buckets
set allowed_mime_types = (
  select array_agg(distinct mime_type order by mime_type)
  from unnest(coalesce(allowed_mime_types, array[]::text[]) || array['application/pdf']::text[]) as mime_type
)
where id = 'routine-question-media';

commit;
