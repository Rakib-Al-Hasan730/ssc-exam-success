-- Enforce the CQ upload limits at the Storage service, not only in the browser.
DO $migration$
BEGIN
  UPDATE storage.buckets
  SET file_size_limit = 10485760,
      allowed_mime_types = ARRAY[
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/pdf'
      ]::text[]
  WHERE id = 'cq-answers';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Expected private cq-answers storage bucket was not found';
  END IF;
END;
$migration$;
