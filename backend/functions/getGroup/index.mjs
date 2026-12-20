// GET /groups/{id}
// Members only. Returns {name, budget, exchangeDate, status, isOrganiser,
// members: [{userId, displayName, hasWishlist}], myWishlist: {items, note},
// inviteCode and exclusions: [{a, b}] (organiser only)}.
// Never reads MATCH# items, so no pairing can leak from here.
import { handler, json, groupIdParam } from '../../lib/http.mjs';
import { getCallerId } from '../../lib/auth.mjs';
import { loadGroupForMember, queryGroup } from '../../lib/db.mjs';

// A wishlist counts only once it has at least one item (a note alone does not).
function hasWishlist(wishlist) {
  return (wishlist?.items?.length ?? 0) > 0;
}

export const lambdaHandler = handler(async (event) => {
  const userId = getCallerId(event);
  const groupId = groupIdParam(event);
  const { meta, member } = await loadGroupForMember(groupId, userId);
  const isOrganiser = meta.organiserId === userId;

  const [memberItems, exclusionItems] = await Promise.all([
    queryGroup(groupId, 'MEMBER#'),
    isOrganiser ? queryGroup(groupId, 'EXCL#') : Promise.resolve([]),
  ]);

  const members = memberItems
    .map((m) => ({
      userId: m.SK.slice('MEMBER#'.length),
      displayName: m.displayName,
      hasWishlist: hasWishlist(m.wishlist),
      joinedAt: m.joinedAt,
    }))
    .sort((x, y) => (x.joinedAt ?? '').localeCompare(y.joinedAt ?? ''))
    .map(({ userId: id, displayName, hasWishlist: has }) => ({ userId: id, displayName, hasWishlist: has }));

  const body = {
    name: meta.name,
    budget: meta.budget,
    exchangeDate: meta.exchangeDate,
    status: meta.status,
    isOrganiser,
    members,
    myWishlist: {
      items: member.wishlist?.items ?? [],
      note: member.wishlist?.note ?? '',
    },
  };
  if (isOrganiser) {
    body.inviteCode = meta.inviteCode; // so the organiser can re-share the invite link
    body.exclusions = exclusionItems.map((e) => ({ a: e.a, b: e.b }));
  }

  return json(200, body);
});
