// GET /groups
// Returns [{groupId, name, isOrganiser}] for every group the caller belongs to.
// Uses index GSI1 (GSI1PK = USER#<userId>), which every MEMBER# item is written to.
import { QueryCommand } from '@aws-sdk/lib-dynamodb';
import { handler, json } from '../../lib/http.mjs';
import { getCallerId } from '../../lib/auth.mjs';
import { ddb, TABLE } from '../../lib/db.mjs';

export const lambdaHandler = handler(async (event) => {
  const userId = getCallerId(event);

  const groups = [];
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
      groups.push({
        groupId: item.GSI1SK.slice('GROUP#'.length),
        name: item.groupName,
        isOrganiser: item.isOrganiser === true,
        joinedAt: item.joinedAt,
      });
    }
    startKey = res.LastEvaluatedKey;
  } while (startKey);

  // Newest first; joinedAt is only used for sorting.
  groups.sort((x, y) => (y.joinedAt ?? '').localeCompare(x.joinedAt ?? ''));
  return json(
    200,
    groups.map(({ groupId, name, isOrganiser }) => ({ groupId, name, isOrganiser })),
  );
});
