begin;

set local search_path = extensions, public;

select plan(12);

select policy_cmd_is('storage', 'objects', 'delete routine media or own cq answers', 'DELETE',
  'Routine Storage deletion rules are combined into one DELETE policy');
select policy_roles_are('storage', 'objects', 'delete routine media or own cq answers',
  ARRAY['authenticated']::name[],
  'Routine Storage deletion is limited to authenticated users with role/ownership predicates');

select policy_cmd_is('public', 'routine_cq_submission_files', 'delete own or admin routine cq files', 'DELETE',
  'CQ attachment metadata has one combined DELETE policy');
select policy_roles_are('public', 'routine_cq_submission_files', 'delete own or admin routine cq files',
  ARRAY['authenticated']::name[],
  'CQ attachment metadata deletion is limited to authenticated users with role/ownership predicates');

select policy_cmd_is('public', 'routine_cq_submission_files', 'insert own or admin routine cq files', 'INSERT',
  'CQ attachment metadata insertion is restricted to the private answer bucket');
select policy_roles_are('public', 'routine_cq_submission_files', 'insert own or admin routine cq files',
  ARRAY['authenticated']::name[],
  'CQ attachment metadata insertion is authenticated and ownership-scoped');

select ok((
  select coalesce(qual, '') ilike '%owner_id%'
    and coalesce(qual, '') ilike '%auth.uid%'
  from pg_policies where schemaname='storage' and tablename='objects'
    and policyname='delete routine media or own cq answers'
), 'Student Storage DELETE requires owner_id to match auth.uid()');

select ok((
  select coalesce(qual, '') ilike '%routine-question-media%'
    and coalesce(qual, '') ilike '%routine-cq-answers%'
    and coalesce(qual, '') ilike '%storage.foldername(%'
    and coalesce(qual, '') ilike '%routine_cq_submissions%'
    and coalesce(qual, '') ilike '%draft%'
    and coalesce(qual, '') ilike '%returned%'
    and coalesce(qual, '') not ilike '%routine_cq_submission_files%'
  from pg_policies where schemaname='storage' and tablename='objects'
    and policyname='delete routine media or own cq answers'
), 'Student object deletion is scoped to their own editable submission path, matching owner_id, and can clean an upload without metadata');

select ok((
  select coalesce(qual, '') ilike '%routine-cq-answers%'
    and coalesce(qual, '') ilike '%not (exists%'
    and coalesce(qual, '') ilike '%storage.objects%'
    and coalesce(qual, '') ilike '%has_role%'
    and coalesce(qual, '') ilike '%routine_cq_submissions%'
    and coalesce(qual, '') ilike '%storage.foldername(%object_path%'
    and coalesce(qual, '') ilike '%user_id%'
    and coalesce(qual, '') ilike '%draft%'
    and coalesce(qual, '') ilike '%returned%'
  from pg_policies where schemaname='public' and tablename='routine_cq_submission_files'
    and policyname='delete own or admin routine cq files'
), 'Metadata deletion requires Storage API removal and the matching owner/submission path');

select ok((
  select coalesce(with_check, '') ilike '%routine-cq-answers%'
    and coalesce(with_check, '') ilike '%has_role%'
    and coalesce(with_check, '') ilike '%storage.foldername(object_path)%'
    and coalesce(with_check, '') ilike '%routine_cq_submissions%'
    and coalesce(with_check, '') ilike '%user_id%'
    and coalesce(with_check, '') ilike '%draft%'
    and coalesce(with_check, '') ilike '%returned%'
  from pg_policies where schemaname='public' and tablename='routine_cq_submission_files'
    and policyname='insert own or admin routine cq files'
), 'Metadata insertion is restricted to answer-bucket objects under the matching owner/submission path');

select is((
  select count(*)::integer from pg_policies where schemaname='storage' and tablename='objects'
    and policyname in ('admin delete routine question media','delete own routine cq draft answers',
      'admin delete routine cq answer objects','delete routine media or own cq answers')
), 1, 'Only one known routine Storage DELETE policy remains');
select is((
  select count(*)::integer from pg_policies where schemaname='public' and tablename='routine_cq_submission_files'
    and policyname in ('admin delete routine cq files','delete own draft routine cq files',
      'delete own or admin routine cq files')
), 1, 'Only one known CQ attachment metadata DELETE policy remains');

select * from finish();
rollback;
