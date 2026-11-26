begin;

select plan(8);

select policy_cmd_is(
  'storage',
  'objects',
  'delete routine media or own cq answers',
  'DELETE',
  'Routine Storage deletion rules are combined into one DELETE policy'
);

select policy_roles_are(
  'storage',
  'objects',
  'delete routine media or own cq answers',
  ARRAY['authenticated']::name[],
  'Routine Storage deletion is limited to authenticated users with role/ownership predicates'
);

select policy_cmd_is(
  'public',
  'routine_cq_submission_files',
  'delete own or admin routine cq files',
  'DELETE',
  'CQ attachment metadata has one combined DELETE policy'
);

select policy_roles_are(
  'public',
  'routine_cq_submission_files',
  'delete own or admin routine cq files',
  ARRAY['authenticated']::name[],
  'CQ attachment metadata deletion is limited to authenticated users with role/ownership predicates'
);

select * from finish();
rollback;

select ok(
  (
    select coalesce(qual, '') like '%routine-question-media%'
      and coalesce(qual, '') like '%routine-cq-answers%'
      and coalesce(qual, '') like '%storage.foldername(name)%'
      and coalesce(qual, '') like '%routine_cq_submissions%'
      and coalesce(qual, '') like '%storage.objects%'
      and coalesce(qual, '') ilike '%not (exists%'
      and coalesce(qual, '') like '%draft%'
      and coalesce(qual, '') like '%returned%'
      and coalesce(qual, '') not like '%routine_cq_submission_files%'
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'delete routine media or own cq answers'
  ),
  'Student object deletion is scoped to their own editable submission path and can clean an upload without metadata'
);

select ok(
  (
    select coalesce(qual, '') like '%has_role%'
      and coalesce(qual, '') like '%routine_cq_submissions%'
      and coalesce(qual, '') like '%user_id%'
      and coalesce(qual, '') like '%draft%'
      and coalesce(qual, '') like '%returned%'
    from pg_policies
    where schemaname = 'public'
      and tablename = 'routine_cq_submission_files'
      and policyname = 'delete own or admin routine cq files'
  ),
  'Metadata deletion remains limited to admins or the owner of an editable submission'
);

select is(
  (
    select count(*)::integer
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname in (
        'admin delete routine question media',
        'delete own routine cq draft answers',
        'admin delete routine cq answer objects',
        'delete routine media or own cq answers'
      )
  ),
  1,
  'Only one known routine Storage DELETE policy remains, avoiding permissive-policy overlap'
);

select is(
  (
    select count(*)::integer
    from pg_policies
    where schemaname = 'public'
      and tablename = 'routine_cq_submission_files'
      and policyname in (
        'admin delete routine cq files',
        'delete own draft routine cq files',
        'delete own or admin routine cq files'
      )
  ),
  1,
  'Only one known CQ attachment metadata DELETE policy remains'
);
