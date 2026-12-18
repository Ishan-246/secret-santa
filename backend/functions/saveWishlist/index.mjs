// PUT /groups/{id}/wishlist
// Body: {items: [string], note}
// Members only. Replaces the caller's wishlist. Allowed after the draw too,
// so a giftee can still update what they would like. Returns {ok: true}.
import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { handler, json, parseBody, groupIdParam, HttpError } from '../../lib/http.mjs';
import { getCallerId } from '../../lib/auth.mjs';
import { ddb, TABLE, keys, loadGroupForMember } from '../../lib/db.mjs';

const MAX_ITEMS = 20;
const MAX_ITEM_LENGTH = 200;
const MAX_NOTE_LENGTH = 500;

function parseWishlist(body) {
  if (!Array.isArray(body.items)) throw new HttpError(400, 'items must be a list of strings');
  const items = [];
  for (const item of body.items) {
    if (typeof item !== 'string') throw new HttpError(400, 'items must be a list of strings');
    const trimmed = item.trim();
    if (trimmed === '') continue; // ignore empty lines
    if (trimmed.length > MAX_ITEM_LENGTH) {
      throw new HttpError(400, `Each item must be at most ${MAX_ITEM_LENGTH} characters`);
    }
    items.push(trimmed);
  }
  if (items.length > MAX_ITEMS) throw new HttpError(400, `At most ${MAX_ITEMS} items`);

  const note = body.note ?? '';
  if (typeof note !== 'string') throw new HttpError(400, 'note must be a string');
  if (note.trim().length > MAX_NOTE_LENGTH) {
    throw new HttpError(400, `note must be at most ${MAX_NOTE_LENGTH} characters`);
  }
  return { items, note: note.trim() };
}

export const lambdaHandler = handler(async (event) => {
  const userId = getCallerId(event);
  const groupId = groupIdParam(event);
  const wishlist = parseWishlist(parseBody(event));
  await loadGroupForMember(groupId, userId); // 404 / 403

  await ddb.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: keys.member(groupId, userId),
      UpdateExpression: 'SET wishlist = :w',
      ConditionExpression: 'attribute_exists(PK)',
      ExpressionAttributeValues: { ':w': wishlist },
    }),
  );

  console.log(JSON.stringify({ level: 'info', msg: 'wishlist saved', groupId, items: wishlist.items.length }));
  return json(200, { ok: true });
});
