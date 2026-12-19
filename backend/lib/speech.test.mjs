import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchSpeech, spokenDate, MAX_SPEECH_CHARS } from './speech.mjs';

const base = { displayName: 'Asha', budget: 500, exchangeDate: '2026-12-25' };

test('spokenDate reads an ISO date', () => {
  assert.equal(spokenDate('2026-12-25'), 'Friday, 25 December');
});

test('names the giftee, budget, date and items', () => {
  const s = matchSpeech({ ...base, wishlist: { items: ['socks', 'a book', 'tea'], note: '' } });
  assert.match(s, /Secret Santa for Asha/);
  assert.match(s, /500 rupees/);
  assert.match(s, /Friday, 25 December/);
  assert.match(s, /socks, a book, and tea/);
  assert.doesNotMatch(s, /note/);
});

test('empty wishlist gets a friendly line', () => {
  const s = matchSpeech({ ...base, wishlist: { items: [], note: '' } });
  assert.match(s, /not written a wishlist/);
});

test('note only', () => {
  const s = matchSpeech({ ...base, wishlist: { items: [], note: 'Size M' } });
  assert.match(s, /They added a note: Size M\./);
  assert.doesNotMatch(s, /not written/);
});

test('a huge wishlist stays under the Polly limit', () => {
  const items = Array.from({ length: 20 }, (_, i) => `item ${i} `.padEnd(200, 'x'));
  const s = matchSpeech({ ...base, wishlist: { items, note: 'n'.repeat(500) } });
  assert.ok(s.length <= MAX_SPEECH_CHARS, `length ${s.length}`);
  assert.match(s, /and \d+ more/);
});
