// GET /groups
// Returns [{groupId, name, isOrganiser, budget, exchangeDate, memberCount, drawn}]
// for every group the caller belongs to, newest first.
// 1. Index GSI1 (GSI1PK = USER#<userId>) lists the caller's MEMBER# items.
// 2. One BatchGetItem reads those groups' META items (budget, date, count, status).
// Groups whose META is gone or that are being deleted are left out.
import { QueryCommand, BatchGetCommand } from '@aws-sdk/lib-dynamodb';
import { handler, json } from '../../lib/http.mjs';
import { getCallerId } from '../../lib/auth.mjs';
import { ddb, TABLE, keys } from '../../lib/db.mjs';

const BATCH_GET = 100; // BatchGetItem limit
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function myMemberships(userId) {
  const out = [];
  let startKey;
  do {
    const res = await ddb.send(
      new QueryCommand({
        TableName: TABLE,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :user',
        ExpressionAttributeValues: { ':user': `USER#${userId}` },
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) {
      out.push({
        groupId: item.GSI1SK.slice('GROUP#'.length),
        name: item.groupName,
        isOrganiser: item.isOrganiser === true,
        joinedAt: item.joinedAt ?? '',
      });
    }
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return out;
}

// groupId -> META fields, retrying anything DynamoDB leaves unprocessed.
async function metas(groupIds) {
  const byId = new Map();
  for (let i = 0; i < groupIds.length; i += BATCH_GET) {
    let request = {
      [TABLE]: {
        Keys: groupIds.slice(i, i + BATCH_GET).map((id) => keys.meta(id)),
        ProjectionExpression: 'PK, budget, exchangeDate, memberCount, #status',
        ExpressionAttributeNames: { '#status': 'status' },
      },
    };
    for (let attempt = 0; request; attempt++) {
      if (attempt === 6) throw new Error('BatchGet left keys unprocessed');
      if (attempt > 0) await sleep(50 * 2 ** attempt);
      const res = await ddb.send(new BatchGetCommand({ RequestItems: request }));
      for (const m of res.Responses?.[TABLE] ?? []) byId.set(m.PK.slice('GROUP#'.length), m);
      request = res.UnprocessedKeys?.[TABLE]?.Keys?.length ? res.UnprocessedKeys : null;
    }
  }
  return byId;
}

export const lambdaHandler = handler(async (event) => {
  const userId = getCallerId(event);

  const memberships = await myMemberships(userId);
  const meta = await metas(memberships.map((g) => g.groupId));

  const groups = memberships
    .filter((g) => meta.has(g.groupId) && meta.get(g.groupId).status !== 'deleting')
    .sort((x, y) => y.joinedAt.localeCompare(x.joinedAt))
    .map(({ groupId, name, isOrganiser }) => {
      const m = meta.get(groupId);
      return {
        groupId,
        name,
        isOrganiser,
        budget: m.budget,
        exchangeDate: m.exchangeDate,
        memberCount: m.memberCount,
        drawn: m.status === 'drawn',
      };
    });

  return json(200, groups);
});
