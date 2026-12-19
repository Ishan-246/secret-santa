import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseGiftIdeas, giftPrompt } from './giftIdeas.mjs';

const good = JSON.stringify([
  { idea: 'Woollen socks', why: 'They asked for socks.', approxPrice: 300 },
  { idea: 'Paperback novel', why: 'They love reading.', approxPrice: 450 },
  { idea: 'Masala chai kit', why: 'Cosy winter evenings.', approxPrice: '₹350' },
  { idea: 'Desk plant', why: 'Brightens a desk.', approxPrice: 250 },
]);

test('parses a clean JSON reply', () => {
  const ideas = parseGiftIdeas(good, 500);
  assert.equal(ideas.length, 4);
  assert.deepEqual(ideas[2], { idea: 'Masala chai kit', why: 'Cosy winter evenings.', approxPrice: 350 });
});

test('accepts a reply wrapped in a code fence or prose', () => {
  assert.equal(parseGiftIdeas('Sure!\n```json\n' + good + '\n```', 500).length, 4);
});

test('drops over-budget and malformed ideas', () => {
  const text = JSON.stringify([
    { idea: 'Watch', why: 'Nice.', approxPrice: 5000 },
    { idea: '', why: 'x', approxPrice: 100 },
    null,
    { idea: 'Mug', why: 'For tea.', approxPrice: 200 },
  ]);
  assert.deepEqual(parseGiftIdeas(text, 500), [{ idea: 'Mug', why: 'For tea.', approxPrice: 200 }]);
});

test('keeps at most 4', () => {
  const five = Array.from({ length: 5 }, (_, i) => ({ idea: `Gift ${i}`, why: 'Why not.', approxPrice: 100 }));
  assert.equal(parseGiftIdeas(JSON.stringify(five), 500).length, 4);
});

test('throws on no JSON, bad JSON, or nothing usable', () => {
  assert.throws(() => parseGiftIdeas('I cannot help', 500));
  assert.throws(() => parseGiftIdeas('[{"idea": ', 500));
  assert.throws(() => parseGiftIdeas('[{"idea":"Car","why":"Fast.","approxPrice":900000}]', 500));
});

test('prompt carries budget and wishlist but not the name', () => {
  const p = giftPrompt({ budget: 500, items: ['socks'], note: 'blue' });
  assert.match(p, /500 rupees/);
  assert.match(p, /- socks/);
  assert.match(p, /<note>blue<\/note>/);
  assert.match(giftPrompt({ budget: 500, items: [], note: '' }), /empty/);
});
