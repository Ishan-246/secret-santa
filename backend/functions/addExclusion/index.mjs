// POST /groups/{id}/exclusions
// Body: {a, b} (two member user ids who must not gift each other, either way)
// Organiser only, and only while the group is open. Returns {ok: true}.
// Adding the same pair twice is fine: the ids are sorted, so it is one item.
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { handler, json, parseBody, requireString, groupIdParam, HttpError } from '../../lib/http.mjs';
import { getCallerId } from '../../lib/auth.mjs';
import { ddb, TABLE, keys, getItem, loadGroupForOrganiser } from '../../lib/db.mjs';

export const lambdaHandler = handler(async (event) => {
  const userId = getCallerId(event);
  const groupId = groupIdParam(event);
  const body = parseBody(event);
  const a = requireString(body, 'a', 64);
  const b = requireString(body, 'b', 64);
  if (a === b) throw new HttpError(400, 'a and b must be two different members');

  const meta = await loadGroupForOrganiser(groupId, userId); // 404 / 403
  if (meta.status !== 'open') throw new HttpError(409, 'This group has already been drawn');

  const [memberA, memberB] = await Promise.all([getItem(keys.member(groupId, a)), getItem(keys.member(groupId, b))]);
  if (!memberA || !memberB) throw new HttpError(400, 'a and b must both be members of this group');

  const [x, y] = [a, b].sort();
  await ddb.send(
    new PutCommand({
      TableName: TABLE,
      Item: { ...keys.exclusion(groupId, x, y), a: x, b: y },
    }),
  );

  console.log(JSON.stringify({ level: 'info', msg: 'exclusion added', groupId }));
  return json(200, { ok: true });
});
