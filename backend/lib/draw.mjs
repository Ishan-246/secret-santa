// The Secret Santa draw. Pure function: no AWS code, easy to test.
//
// draw(memberIds, exclusions, randomInt) returns { santaId: gifteeId }.
// - memberIds: array of user ids (3 or more)
// - exclusions: array of pairs that must not give to each other, either
//   direction. Each pair is { a, b } (as stored in DynamoDB) or [a, b].
// - randomInt(max): returns an integer in [0, max). Defaults to crypto.randomInt.
//
// Method: Fisher-Yates shuffle, then one circle (each person gives to the
// next, the last gives to the first). If any adjacent pair is excluded,
// shuffle again. After MAX_ATTEMPTS, give up with code IMPOSSIBLE.
import crypto from 'node:crypto';

export const MAX_ATTEMPTS = 1000;

function drawError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function shuffle(items, randomInt) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function draw(memberIds, exclusions = [], randomInt = crypto.randomInt) {
  if (!Array.isArray(memberIds) || memberIds.length < 3) {
    throw drawError('NOT_ENOUGH_MEMBERS', 'A draw needs at least 3 members');
  }

  // Store each excluded pair in both directions for quick lookup.
  const blocked = new Set();
  for (const pair of exclusions) {
    const [a, b] = Array.isArray(pair) ? pair : [pair.a, pair.b];
    blocked.add(`${a}\u0000${b}`);
    blocked.add(`${b}\u0000${a}`);
  }

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const circle = shuffle(memberIds, randomInt);
    const result = {};
    let ok = true;
    for (let i = 0; i < circle.length; i++) {
      const santa = circle[i];
      const giftee = circle[(i + 1) % circle.length];
      if (blocked.has(`${santa}\u0000${giftee}`)) {
        ok = false;
        break;
      }
      result[santa] = giftee;
    }
    if (ok) return result;
  }

  throw drawError('IMPOSSIBLE', 'No valid draw with these off-limits pairs');
}
