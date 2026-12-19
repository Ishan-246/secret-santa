// DynamoDB access shared by every Lambda. One table, see CLAUDE.md for the item layout.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { HttpError } from './http.mjs';

export const TABLE = process.env.TABLE_NAME;

// Created once per Lambda container and reused across requests.
export const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

// Key builders, so the "GROUP#..." strings are written in one place.
export const keys = {
  meta: (groupId) => ({ PK: `GROUP#${groupId}`, SK: 'META' }),
  member: (groupId, userId) => ({ PK: `GROUP#${groupId}`, SK: `MEMBER#${userId}` }),
  exclusion: (groupId, a, b) => {
    const [x, y] = [a, b].sort();
    return { PK: `GROUP#${groupId}`, SK: `EXCL#${x}#${y}` };
  },
  match: (groupId, santaId) => ({ PK: `GROUP#${groupId}`, SK: `MATCH#${santaId}` }),
  invite: (code) => ({ PK: `INVITE#${code}`, SK: 'INVITE' }),
  userIndex: (userId, groupId) => ({ GSI1PK: `USER#${userId}`, GSI1SK: `GROUP#${groupId}` }),
};

export async function getItem(key) {
  const res = await ddb.send(new GetCommand({ TableName: TABLE, Key: key }));
  return res.Item;
}

// All items in a group whose SK starts with prefix (e.g. "MEMBER#"), across pages.
export async function queryGroup(groupId, prefix) {
  const items = [];
  let startKey;
  do {
    const res = await ddb.send(
      new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: { ':pk': `GROUP#${groupId}`, ':prefix': prefix },
        ExclusiveStartKey: startKey,
      }),
    );
    items.push(...(res.Items ?? []));
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return items;
}

// Loads META and the caller's MEMBER item. 404 if no group, 403 if not a member.
export async function loadGroupForMember(groupId, userId) {
  const [meta, member] = await Promise.all([getItem(keys.meta(groupId)), getItem(keys.member(groupId, userId))]);
  if (!meta) throw new HttpError(404, 'Group not found');
  if (!member) throw new HttpError(403, 'You are not a member of this group');
  return { meta, member };
}

// Loads META and checks the caller is the organiser. 404 if no group, 403 if not organiser.
export async function loadGroupForOrganiser(groupId, userId) {
  const meta = await getItem(keys.meta(groupId));
  if (!meta) throw new HttpError(404, 'Group not found');
  if (meta.organiserId !== userId) throw new HttpError(403, 'Only the organiser can do this');
  return meta;
}

// For routes that build on the caller's match (voice, gift ideas).
// 404 no group, 403 not a member, 404 before the draw.
// Reads only MATCH#<callerId> and that one giftee, never other pairings.
export async function loadMyMatch(groupId, userId) {
  const { meta } = await loadGroupForMember(groupId, userId);
  const match = await getItem(keys.match(groupId, userId));
  if (!match) throw new HttpError(404, 'No match yet: the draw has not happened');
  const giftee = await getItem(keys.member(groupId, match.gifteeId));
  if (!giftee) throw new Error('Match points to a missing member');
  return {
    meta,
    giftee: {
      displayName: giftee.displayName,
      wishlist: { items: giftee.wishlist?.items ?? [], note: giftee.wishlist?.note ?? '' },
    },
  };
}

// When a TransactWriteItems fails, DynamoDB says why for each item, in order.
// Returns e.g. ['None', 'ConditionalCheckFailed'], or [] for other errors.
export function cancellationCodes(err) {
  if (err.name !== 'TransactionCanceledException') return [];
  return (err.CancellationReasons ?? []).map((r) => r.Code);
}
