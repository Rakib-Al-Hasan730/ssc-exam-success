-- Rollback for 20261123124000_restrict_cq_storage_uploads.sql
-- Restores the previous unlimited/unrestricted bucket configuration.
BEGIN;
UPDATE storage.buckets
SET file_size_limit = NULL,
    allowed_mime_types = NULL
WHERE id = 'cq-answers';
COMMIT;
