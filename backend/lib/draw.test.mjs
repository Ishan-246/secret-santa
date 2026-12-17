// Tests for the draw. Run with: node --test backend/lib
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draw, MAX_ATTEMPTS } from './draw.mjs';

const ids = (n) => Array.from({ length: n }, (_, i) => `user-${i}`);

// Small seeded random number generator (mulberry32), so a test can repeat a draw.
function seededRandomInt(seed) {
  let s = seed >>> 0;
  return (max) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return Math.floor(r * max);
  };
}

// Exclusions that are always satisfiable: a few disjoint pairs, none for 3 members.
function safeExclusions(members) {
  const n = members.length;
  const out = [];
  if (n >= 4) out.push({ a: members[0], b: members[1] });
  if (n >= 6) out.push({ a: members[2], b: members[3] }, { a: members[4], b: members[5] });
  return out;
}

test('1000 runs, 3 to 20 members: no self-gifting, permutation, exclusions respected', () => {
  for (let run = 0; run < 1000; run++) {
    const members = ids(3 + (run % 18));
    const exclusions = safeExclusions(members);
    const result = draw(members, exclusions);

    // Every member is a santa exactly once.
    assert.deepEqual(Object.keys(result).sort(), [...members].sort());

    // Giftees are a permutation of the members.
    assert.deepEqual(Object.values(result).sort(), [...members].sort());

    // Nobody gifts themselves.
    for (const [santa, giftee] of Object.entries(result)) {
      assert.notEqual(santa, giftee);
    }

    // No excluded pair in either direction.
    for (const { a, b } of exclusions) {
      assert.notEqual(result[a], b, `${a} must not gift ${b}`);
      assert.notEqual(result[b], a, `${b} must not gift ${a}`);
    }
  }
});

test('result is a single circle through every member', () => {
  for (let n = 3; n <= 20; n++) {
    const members = ids(n);
    const result = draw(members, safeExclusions(members));
    const seen = new Set();
    let current = members[0];
    for (let step = 0; step < n; step++) {
      assert.ok(!seen.has(current), 'circle closed early, so it is more than one loop');
      seen.add(current);
      current = result[current];
    }
    assert.equal(current, members[0], 'circle must return to the start after n steps');
    assert.equal(seen.size, n);
  }
});

test('fewer than 3 members throws NOT_ENOUGH_MEMBERS', () => {
  for (const members of [[], ids(1), ids(2)]) {
    assert.throws(() => draw(members, []), { code: 'NOT_ENOUGH_MEMBERS' });
  }
});

test('impossible exclusions throw IMPOSSIBLE after the attempt limit', () => {
  // With 3 people in one circle, every pair is next to each other, so any exclusion is impossible.
  const members = ids(3);
  let calls = 0;
  const countingRandom = (max) => {
    calls++;
    return Math.floor(Math.random() * max);
  };
  assert.throws(() => draw(members, [{ a: 'user-0', b: 'user-1' }], countingRandom), { code: 'IMPOSSIBLE' });
  // A shuffle of 3 items calls randomInt twice.
  assert.equal(calls, MAX_ATTEMPTS * 2);
});

test('everyone excluded from everyone throws IMPOSSIBLE', () => {
  const members = ids(5);
  const exclusions = [];
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) exclusions.push([members[i], members[j]]);
  assert.throws(() => draw(members, exclusions), { code: 'IMPOSSIBLE' });
});

test('exclusions given as [a, b] arrays are respected', () => {
  const members = ids(6);
  for (let run = 0; run < 200; run++) {
    const result = draw(members, [['user-0', 'user-1']]);
    assert.notEqual(result['user-0'], 'user-1');
    assert.notEqual(result['user-1'], 'user-0');
  }
});

test('same injected random function gives the same draw', () => {
  const members = ids(10);
  const exclusions = safeExclusions(members);
  const first = draw(members, exclusions, seededRandomInt(42));
  const second = draw(members, exclusions, seededRandomInt(42));
  assert.deepEqual(first, second);

  // And a different seed is (almost certainly) a different draw.
  const other = draw(members, exclusions, seededRandomInt(7));
  assert.notDeepEqual(first, other);
});

test('does not change the input array', () => {
  const members = ids(8);
  const copy = [...members];
  draw(members, []);
  assert.deepEqual(members, copy);
});
