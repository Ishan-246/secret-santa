// POST /join
// Body: {inviteCode, displayName}
// Returns {groupId}. 404 if the code is unknown, 409 if already a member or the group is drawn.
import { TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { handler, json, parseBody, requireString, HttpError } from '../../lib/http.mjs';
import { getCallerId } from '../../lib/auth.mjs';
import { ddb, TABLE, keys, getItem, cancellationCodes } from '../../lib/db.mjs';

export const lambdaHandler = handler(async (event) => {
  const userId = getCallerId(event);
  const body = parseBody(event);
  const inviteCode = requireString(body, 'inviteCode', 20).toUpperCase();
  const displayName = requireString(body, 'displayName', 40);

  const invite = await getItem(keys.invite(inviteCode));
  if (!invite) throw new HttpError(404, 'Invite code not found');
  const { groupId } = invite;

  const meta = await getItem(keys.meta(groupId));
  if (!meta) throw new HttpError(404, 'Group not found');
  if (meta.status !== 'open') throw new HttpError(409, 'This group has already been drawn');

  // One transaction: add the member (only if not already one) and bump
  // memberCount (only if the group is still open). runDraw checks memberCount,
  // so a join that lands mid-draw cannot leave someone without a match.
  try {
    await ddb.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: TABLE,
              Item: {
                ...keys.member(groupId, userId),
                ...keys.userIndex(userId, groupId),
                displayName,
                wishlist: { items: [], note: '' },
                joinedAt: new Date().toISOString(),
                groupName: meta.name,
                isOrganiser: false,
              },
              ConditionExpression: 'attribute_not_exists(PK)',
            },
          },
          {
            Update: {
              TableName: TABLE,
              Key: keys.meta(groupId),
              UpdateExpression: 'ADD memberCount :one',
              ConditionExpression: '#status = :open',
              ExpressionAttributeNames: { '#status': 'status' },
              ExpressionAttributeValues: { ':one': 1, ':open': 'open' },
            },
          },
        ],
      }),
    );
  } catch (err) {
    const [memberCode, metaCode] = cancellationCodes(err);
    if (memberCode === 'ConditionalCheckFailed') throw new HttpError(409, 'You are already a member of this group');
    if (metaCode === 'ConditionalCheckFailed') throw new HttpError(409, 'This group has already been drawn');
    throw err;
  }

  console.log(JSON.stringify({ level: 'info', msg: 'member joined', groupId }));
  return json(200, { groupId });
});
