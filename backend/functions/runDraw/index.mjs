// POST /groups/{id}/draw
// Organiser only. Needs 3+ members. Returns {status: "drawn"}.
// 409 if already drawn (or someone joined mid-draw), 422 if no valid draw.
//
// Writes every MATCH# item and sets META status to "drawn" in ONE
// TransactWriteItems, conditional on status = "open" AND memberCount = the
// number of members we drew for. All or nothing: no half-drawn group.
// Never logs who drew whom, only counts.
import { TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { handler, json, groupIdParam, HttpError } from '../../lib/http.mjs';
import { getCallerId } from '../../lib/auth.mjs';
import { ddb, TABLE, keys, getItem, queryGroup, loadGroupForOrganiser, cancellationCodes } from '../../lib/db.mjs';
import { draw } from '../../lib/draw.mjs';

// TransactWriteItems takes at most 100 items: 1 META update + 1 MATCH per member.
const MAX_MEMBERS = 99;

export const lambdaHandler = handler(async (event) => {
  const userId = getCallerId(event);
  const groupId = groupIdParam(event);

  const meta = await loadGroupForOrganiser(groupId, userId); // 404 / 403
  if (meta.status !== 'open') throw new HttpError(409, 'This group has already been drawn');

  const [memberItems, exclusionItems] = await Promise.all([queryGroup(groupId, 'MEMBER#'), queryGroup(groupId, 'EXCL#')]);
  const memberIds = memberItems.map((m) => m.SK.slice('MEMBER#'.length));

  if (memberIds.length < 3) throw new HttpError(422, 'A draw needs at least 3 members');
  if (memberIds.length > MAX_MEMBERS) throw new HttpError(422, `A draw supports at most ${MAX_MEMBERS} members`);

  let matches;
  try {
    matches = draw(
      memberIds,
      exclusionItems.map((e) => ({ a: e.a, b: e.b })),
    );
  } catch (err) {
    if (err.code === 'IMPOSSIBLE') {
      throw new HttpError(422, 'No valid draw with these off-limits pairs. Remove one and try again.');
    }
    if (err.code === 'NOT_ENOUGH_MEMBERS') throw new HttpError(422, 'A draw needs at least 3 members');
    throw err;
  }

  const now = new Date().toISOString();
  const transactItems = [
    {
      Update: {
        TableName: TABLE,
        Key: keys.meta(groupId),
        UpdateExpression: 'SET #status = :drawn, drawnAt = :now',
        ConditionExpression: '#status = :open AND memberCount = :count',
        ExpressionAttributeNames: { '#status': 'status' },
        ExpressionAttributeValues: { ':drawn': 'drawn', ':open': 'open', ':now': now, ':count': memberIds.length },
      },
    },
    ...Object.entries(matches).map(([santaId, gifteeId]) => ({
      Put: {
        TableName: TABLE,
        Item: { ...keys.match(groupId, santaId), gifteeId, createdAt: now },
      },
    })),
  ];

  try {
    await ddb.send(new TransactWriteCommand({ TransactItems: transactItems }));
  } catch (err) {
    const [metaCode] = cancellationCodes(err);
    if (metaCode === 'ConditionalCheckFailed') {
      const latest = await getItem(keys.meta(groupId));
      if (latest?.status !== 'open') throw new HttpError(409, 'This group has already been drawn');
      throw new HttpError(409, 'The member list changed while drawing. Please try again.');
    }
    throw err;
  }

  console.log(
    JSON.stringify({ level: 'info', msg: 'draw complete', groupId, members: memberIds.length, exclusions: exclusionItems.length }),
  );
  return json(200, { status: 'drawn' });
});
