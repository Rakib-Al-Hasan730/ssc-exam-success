begin;

select plan(4);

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
