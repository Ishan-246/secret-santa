// GET /groups/{id}/my-match
// Returns {giftee: {displayName, wishlist: {items, note}}, budget, exchangeDate}.
// Reads only MATCH#<callerId>, then the giftee's MEMBER# item and META, so a
// caller can never see anyone else's pairing. 404 before the draw (and for
// anyone who is not in the draw).
import { handler, json, groupIdParam, HttpError } from '../../lib/http.mjs';
import { getCallerId } from '../../lib/auth.mjs';
import { keys, getItem } from '../../lib/db.mjs';

export const lambdaHandler = handler(async (event) => {
  const userId = getCallerId(event);
  const groupId = groupIdParam(event);

  const match = await getItem(keys.match(groupId, userId));
  if (!match) throw new HttpError(404, 'No match yet: the draw has not happened');

  const [giftee, meta] = await Promise.all([getItem(keys.member(groupId, match.gifteeId)), getItem(keys.meta(groupId))]);
  if (!giftee || !meta) throw new Error('Match points to a missing member or group');

  return json(200, {
    giftee: {
      displayName: giftee.displayName,
      wishlist: {
        items: giftee.wishlist?.items ?? [],
        note: giftee.wishlist?.note ?? '',
      },
    },
    budget: meta.budget,
    exchangeDate: meta.exchangeDate,
  });
});
