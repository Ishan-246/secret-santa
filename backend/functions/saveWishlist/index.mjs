// PUT /groups/{id}/wishlist
// Body: {items: [string], note}
// Members only. Replaces the caller's wishlist. Returns {ok: true}.
// Items are trimmed and blank lines dropped; at least 1 must remain (else 400),
// at most 20, each up to 200 characters. The note is optional.
// Locked once the names are drawn (409): each Santa shops from the list they saw.
// The save is one transaction conditional on META status = "open", so a save
// racing the draw cannot slip in after it.
import { TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { handler, json, parseBody, groupIdParam, HttpError } from '../../lib/http.mjs';
import { getCallerId } from '../../lib/auth.mjs';
import { ddb, TABLE, keys, loadGroupForMember, getItem, cancellationCodes } from '../../lib/db.mjs';

const LOCKED = 'Wishlists are locked: the names have been drawn';

function notOpen(status) {
  if (status === 'drawn') return new HttpError(409, LOCKED);
  return new HttpError(404, 'Group not found'); // being deleted
}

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
  if (items.length === 0) throw new HttpError(400, 'Add at least one gift idea');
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
  const { meta } = await loadGroupForMember(groupId, userId); // 404 / 403
  if (meta.status !== 'open') throw notOpen(meta.status);

  try {
    await ddb.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            ConditionCheck: {
              TableName: TABLE,
              Key: keys.meta(groupId),
              ConditionExpression: '#status = :open',
              ExpressionAttributeNames: { '#status': 'status' },
              ExpressionAttributeValues: { ':open': 'open' },
            },
          },
          {
            Update: {
              TableName: TABLE,
              Key: keys.member(groupId, userId),
              UpdateExpression: 'SET wishlist = :w',
              ConditionExpression: 'attribute_exists(PK)',
              ExpressionAttributeValues: { ':w': wishlist },
            },
          },
        ],
      }),
    );
  } catch (err) {
    const [metaCode, memberCode] = cancellationCodes(err);
    if (metaCode === 'ConditionalCheckFailed') {
      const now = await getItem(keys.meta(groupId));
      throw now ? notOpen(now.status) : new HttpError(404, 'Group not found');
    }
    if (memberCode === 'ConditionalCheckFailed') throw new HttpError(403, 'You are not a member of this group');
    throw err;
  }

  console.log(JSON.stringify({ level: 'info', msg: 'wishlist saved', groupId, items: wishlist.items.length }));
  return json(200, { ok: true });
});
