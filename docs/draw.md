# How the draw works, and why it is fair

The draw lives in [`backend/lib/draw.mjs`](../backend/lib/draw.mjs). It is a pure function with no AWS code, so it can be tested on its own:

```js
draw(memberIds, exclusions, randomInt = crypto.randomInt) // -> { santaId: gifteeId }
```

## The method

1. **Shuffle.** Put the members in a random order with a Fisher-Yates shuffle. Walking from the last position to the first, each position swaps with a randomly chosen position at or before it.
2. **Make one circle.** Each person gives to the next person in the shuffled order, and the last person gives to the first. Example: shuffled order Asha, Ben, Chitra, Dev gives Asha → Ben → Chitra → Dev → Asha.
3. **Check the off-limits pairs.** If any santa → giftee pair in the circle is off-limits (say Ben and Chitra are a couple), in either direction, throw the whole circle away and go back to step 1.
4. **Give up honestly.** After 1000 attempts with no valid circle, stop with the code `IMPOSSIBLE`. The API turns that into a 422 with a message asking the organiser to remove a pair.

Fewer than 3 members is refused with `NOT_ENOUGH_MEMBERS`. With 2 people, each would just gift the other, and both would know it.

## Why it is fair

- **Unbiased shuffle.** Fisher-Yates gives every ordering of the members the same chance, as long as each random pick is uniform. The common shortcut `array.sort(() => Math.random() - 0.5)` is biased; we do not use it.
- **Cryptographic randomness.** Each pick uses Node's `crypto.randomInt`, which draws from the operating system's secure random source and is uniform over its range. Nobody, including us, can predict or steer the result.
- **Rejection keeps it uniform.** When a circle breaks an off-limits rule we do not patch it by swapping two people, because patching would make some valid circles more likely than others. We throw it away and shuffle again. Every circle that satisfies the rules is equally likely to be the one we keep.
- **Nobody gifts themselves.** In a circle of 3 or more, the next person is never you.
- **One circle, no closed loops.** Because everyone sits in a single circle, the group never splits into small loops where two people simply swap gifts. That also means no one can work out the whole draw from their own match.
- **Fair to the organiser.** The organiser presses Draw but never sees the result. The Lambda logs only counts (members, off-limits pairs), never who drew whom.

## Why 1000 attempts is enough

Off-limits pairs are usually a few couples or siblings. With 6 or more members and a handful of pairs, a large share of random circles is already valid, so a draw nearly always succeeds within the first few tries. Some rules can never be met: with 3 members, every pair sits next to each other in the circle, so any off-limits pair makes the draw impossible. In those cases, 1000 failed attempts in a row is a clear sign that we should stop and ask the organiser to remove a pair.

## Saving the result safely

`runDraw` writes the result in one DynamoDB `TransactWriteItems` call: one `MATCH#<santa>` item per member plus the group's status change to `drawn`. Either all of it is saved or none of it is. The transaction only succeeds if:

- the group is still `open`, so pressing Draw twice cannot produce two different draws (the second press gets 409), and
- the group's `memberCount` still equals the number of people we drew for, so someone joining at the same moment cannot end up without a match.

Each member's `GET /groups/{id}/my-match` reads only their own `MATCH#` item, then their giftee's name and wishlist.

## Tests

[`backend/lib/draw.test.mjs`](../backend/lib/draw.test.mjs), run with `node --test "backend/lib/*.test.mjs"`:

- 1000 draws for groups of 3 to 20 members: nobody gifts themselves, the giftees are a permutation of the members, and no off-limits pair appears in either direction
- the result is a single circle through every member
- fewer than 3 members → `NOT_ENOUGH_MEMBERS`
- impossible rules → `IMPOSSIBLE`, after exactly 1000 shuffles
- pairs work as `{a, b}` objects or `[a, b]` arrays
- the same injected random function gives the same draw (repeatable), and a different one gives a different draw
- the input list is not modified
