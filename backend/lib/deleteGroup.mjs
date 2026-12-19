// Deletes every item that belongs to a group. Used by the deleteGroup Lambda
// and by scripts/cleanup-smoke.mjs, so both delete in exactly the same way.
//
// A group is: GROUP#<id> / META, MEMBER#*, EXCL#*, MATCH#*, plus INVITE#<code>.
// The "my groups" index rows (GSI1) live on the MEMBER items, so deleting a
// MEMBER item removes it from everyone's group list as well.
import { UpdateCommand, QueryCommand, BatchWriteCommand } from '@aws-sdk/lib-dynamodb';
import { ddb, TABLE, keys } from './db.mjs';

const BATCH = 25; // BatchWriteItem limit

// Every key under GROUP#<id>, across pages (keys only, no data).
async function groupKeys(groupId) {
  const out = [];
  let startKey;
  do {
    const res = await ddb.send(
      new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: 'PK = :pk',
        ExpressionAttributeValues: { ':pk': `GROUP#${groupId}` },
        ProjectionExpression: 'PK, SK',
        ExclusiveStartKey: startKey,
      }),
    );
    out.push(...(res.Items ?? []));
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return out;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Deletes keys 25 at a time, retrying anything DynamoDB leaves unprocessed.
async function deleteKeys(keyList) {
  for (let i = 0; i < keyList.length; i += BATCH) {
    let requests = keyList.slice(i, i + BATCH).map((Key) => ({ DeleteRequest: { Key } }));
    for (let attempt = 0; requests.length > 0; attempt++) {
      if (attempt === 6) throw new Error(`BatchWrite left ${requests.length} items unprocessed`);
      if (attempt > 0) await sleep(50 * 2 ** attempt);
      const res = await ddb.send(new BatchWriteCommand({ RequestItems: { [TABLE]: requests } }));
      requests = res.UnprocessedItems?.[TABLE] ?? [];
    }
  }
}

// meta: the group's META item (already loaded and checked by the caller).
// Returns the number of items deleted.
export async function deleteGroupItems(groupId, meta) {
  // 1. Mark the group so joins and draws fail from now on (both require
  //    status = "open"), so nobody can add an item while we delete.
  await ddb.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: keys.meta(groupId),
      UpdateExpression: 'SET #status = :deleting',
      ConditionExpression: 'attribute_exists(PK)',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':deleting': 'deleting' },
    }),
  );

  // 2. The invite first (no new joins), then members, pairs and matches,
  //    and META last: if anything fails, the organiser can simply retry.
  const all = await groupKeys(groupId);
  const rest = all.filter((k) => k.SK !== 'META');
  const invite = meta.inviteCode ? [keys.invite(meta.inviteCode)] : [];
  await deleteKeys(invite);
  await deleteKeys(rest);
  await deleteKeys([keys.meta(groupId)]);
  return invite.length + all.length;
}
