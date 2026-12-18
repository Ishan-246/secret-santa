// POST /groups
// Body: {name, budget, exchangeDate, displayName}
// The caller becomes the organiser and the first member.
// Returns 201 {groupId, inviteCode}.
import crypto from 'node:crypto';
import { TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { handler, json, parseBody, requireString, HttpError } from '../../lib/http.mjs';
import { getCallerId } from '../../lib/auth.mjs';
import { ddb, TABLE, keys } from '../../lib/db.mjs';

// No 0/O or 1/I/L, so codes are easy to read aloud and type.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 8;
const MAX_BUDGET = 1_000_000;

function newInviteCode() {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  return code;
}

function parseBudget(value) {
  const budget = typeof value === 'string' ? Number(value) : value;
  if (!Number.isInteger(budget) || budget <= 0 || budget > MAX_BUDGET) {
    throw new HttpError(400, `budget must be a whole number of rupees between 1 and ${MAX_BUDGET}`);
  }
  return budget;
}

function parseExchangeDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new HttpError(400, 'exchangeDate must be a date like 2026-12-25');
  }
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, 'exchangeDate is not a real date');
  }
  return value;
}

export const lambdaHandler = handler(async (event) => {
  const userId = getCallerId(event);
  const body = parseBody(event);
  const name = requireString(body, 'name', 60);
  const displayName = requireString(body, 'displayName', 40);
  const budget = parseBudget(body.budget);
  const exchangeDate = parseExchangeDate(body.exchangeDate);

  const groupId = crypto.randomUUID();
  const now = new Date().toISOString();

  // An invite code could (very rarely) already exist. The INVITE write is
  // conditional, so on a clash the whole transaction fails and we try a new code.
  for (let attempt = 1; attempt <= 3; attempt++) {
    const inviteCode = newInviteCode();
    try {
      await ddb.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: TABLE,
                Item: {
                  ...keys.meta(groupId),
                  name,
                  budget,
                  exchangeDate,
                  organiserId: userId,
                  inviteCode,
                  status: 'open',
                  memberCount: 1,
                  createdAt: now,
                },
                ConditionExpression: 'attribute_not_exists(PK)',
              },
            },
            {
              Put: {
                TableName: TABLE,
                Item: {
                  ...keys.member(groupId, userId),
                  ...keys.userIndex(userId, groupId),
                  displayName,
                  wishlist: { items: [], note: '' },
                  joinedAt: now,
                  groupName: name,
                  isOrganiser: true,
                },
              },
            },
            {
              Put: {
                TableName: TABLE,
                Item: { ...keys.invite(inviteCode), groupId },
                ConditionExpression: 'attribute_not_exists(PK)',
              },
            },
          ],
        }),
      );
      console.log(JSON.stringify({ level: 'info', msg: 'group created', groupId, attempt }));
      return json(201, { groupId, inviteCode });
    } catch (err) {
      const clash = err.name === 'TransactionCanceledException' && attempt < 3;
      if (!clash) throw err;
      console.log(JSON.stringify({ level: 'warn', msg: 'invite code clash, retrying', attempt }));
    }
  }
});
