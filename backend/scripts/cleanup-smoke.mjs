#!/usr/bin/env node
// Deletes groups left behind by scripts/smoke.sh.
//
// A group is deleted only if EVERY member, and the organiser, is one of the
// three smoke-test users (SMOKE_EMAIL, SMOKE_EMAIL_2, SMOKE_EMAIL_3). A group
// with any other member is never touched. Membership is checked again right
// before each delete.
//
// Usage (from the repo root):
//   node backend/scripts/cleanup-smoke.mjs            # dry run: list only
//   node backend/scripts/cleanup-smoke.mjs --delete   # delete what the dry run lists
//   add --smoke-named to also require the group name to start with "Smoke "
//   (what smoke.sh creates); smoke.sh uses this so groups a person made by
//   hand while signed in as a test user are left alone.
//
// Uses the AWS CLI profile (AWS_PROFILE, default ishan-dev) and region
// (AWS_REGION, default ap-southeast-2). Reads no passwords.
import { execFileSync } from 'node:child_process';

process.env.AWS_PROFILE ??= 'ishan-dev';
process.env.AWS_REGION ??= 'ap-southeast-2';
process.env.TABLE_NAME ??= 'SecretSanta';
const STACK = process.env.STACK_NAME ?? 'secret-santa';
const DELETE = process.argv.includes('--delete');
const SMOKE_NAMED = process.argv.includes('--smoke-named');

// Imported after the env is set, because db.mjs reads TABLE_NAME on load.
const { QueryCommand } = await import('@aws-sdk/lib-dynamodb');
const { ddb, TABLE, getItem, keys, queryGroup } = await import('../lib/db.mjs');
const { deleteGroupItems } = await import('../lib/deleteGroup.mjs');

function aws(args) {
  return execFileSync('aws', [...args, '--output', 'text'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
    .replace(/\r/g, '')
    .trim();
}

// Same lookup as smoke.sh: this shell's env, else the Windows user env.
function setting(name) {
  let v = process.env[name];
  if (!v && process.platform === 'win32') {
    v = execFileSync('powershell.exe', ['-NoProfile', '-Command', `[Environment]::GetEnvironmentVariable('${name}','User')`], {
      encoding: 'utf8',
    }).trim();
  }
  if (!v) throw new Error(`Missing setting ${name}`);
  return v;
}

const poolId = aws(['cloudformation', 'describe-stacks', '--stack-name', STACK, '--query', "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue"]);

// email -> Cognito sub (the userId the API stores)
const smokeUsers = new Map();
for (const name of ['SMOKE_EMAIL', 'SMOKE_EMAIL_2', 'SMOKE_EMAIL_3']) {
  const email = setting(name);
  const sub = aws(['cognito-idp', 'list-users', '--user-pool-id', poolId, '--filter', `email = "${email}"`, '--query', "Users[0].Attributes[?Name=='sub'].Value | [0]"]);
  if (!sub || sub === 'None') throw new Error(`No Cognito user for ${name}`);
  smokeUsers.set(sub, name);
}
const isSmoke = (id) => smokeUsers.has(id);

// Every group any smoke user belongs to, from the "my groups" index.
async function groupsOf(userId) {
  const ids = [];
  let startKey;
  do {
    const res = await ddb.send(
      new QueryCommand({
        TableName: TABLE,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: { ':pk': `USER#${userId}` },
        ExclusiveStartKey: startKey,
      }),
    );
    for (const it of res.Items ?? []) ids.push(it.GSI1SK.replace(/^GROUP#/, ''));
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return ids;
}

// Returns {meta, members, onlySmoke} for one group.
async function inspect(groupId) {
  const [meta, members] = await Promise.all([getItem(keys.meta(groupId)), queryGroup(groupId, 'MEMBER#')]);
  const memberIds = members.map((m) => m.SK.replace(/^MEMBER#/, ''));
  const onlySmoke =
    Boolean(meta) &&
    isSmoke(meta.organiserId) &&
    memberIds.length > 0 &&
    memberIds.every(isSmoke) &&
    (!SMOKE_NAMED || String(meta.name).startsWith('Smoke '));
  return { meta, memberIds, onlySmoke };
}

const groupIds = new Set();
for (const sub of smokeUsers.keys()) for (const g of await groupsOf(sub)) groupIds.add(g);

const toDelete = [];
const kept = [];
for (const groupId of groupIds) {
  const g = await inspect(groupId);
  if (g.onlySmoke) toDelete.push({ groupId, ...g });
  else kept.push({ groupId, ...g });
}
toDelete.sort((a, b) => (a.meta.createdAt ?? '').localeCompare(b.meta.createdAt ?? ''));

console.log(`Smoke users: ${[...smokeUsers.values()].join(', ')}`);
console.log(`Groups with a smoke user: ${groupIds.size}. Only smoke members: ${toDelete.length}. Kept: ${kept.length}.`);
console.log('');
for (const g of toDelete) {
  console.log(`  ${g.groupId}  ${String(g.meta.createdAt ?? '').slice(0, 19)}  ${g.meta.status.padEnd(6)}  ${g.memberIds.length} members  ${g.meta.name}`);
}
for (const g of kept) {
  const others = g.memberIds.filter((id) => !isSmoke(id)).length;
  console.log(`  KEEP ${g.groupId}  ${g.meta?.name ?? '(no META)'}  (${others} non-smoke member(s)${SMOKE_NAMED ? ', or not a Smoke name' : ''})`);
}

if (!DELETE) {
  console.log('\nDry run: nothing deleted. Run again with --delete to delete the groups listed above.');
  process.exit(0);
}

let done = 0;
for (const { groupId } of toDelete) {
  const g = await inspect(groupId); // check again right before deleting
  if (!g.onlySmoke) {
    console.log(`  skipped ${groupId}: membership changed`);
    continue;
  }
  await deleteGroupItems(groupId, g.meta);
  done++;
}
console.log(`\nDeleted ${done} group(s).`);
