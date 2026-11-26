begin;

select plan(4);

select policy_cmd_is(
  'storage',
  'objects',
  'admin delete routine cq answer objects',
  'DELETE',
  'Only the admin Storage cleanup policy may delete routine answer objects'
);

select policy_roles_are(
  'storage',
  'objects',
  'admin delete routine cq answer objects',
  ARRAY['authenticated']::name[],
  'Routine answer object deletion is limited to authenticated admins by its predicate'
);

select policy_cmd_is(
  'public',
  'routine_cq_submission_files',
  'delete own draft routine cq files',
  'DELETE',
  'Students may delete attachment metadata only through the dedicated DELETE policy'
);

select policy_roles_are(
  'public',
  'routine_cq_submission_files',
  'delete own draft routine cq files',
  ARRAY['authenticated']::name[],
  'Student attachment metadata deletion is available only to authenticated users'
);

select * from finish();
rollback;
