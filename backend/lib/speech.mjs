// Builds the text Amazon Polly reads out on the My Match screen.
// Pure function, no AWS code, so it is unit tested in speech.test.mjs.

// Polly neural voices accept up to 3000 billed characters per request.
export const MAX_SPEECH_CHARS = 2800;

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// "2026-12-25" -> "Friday, 25 December" (built by hand: locale output differs between Node versions)
export function spokenDate(isoDate) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

// ["a"] -> "a"; ["a","b"] -> "a and b"; ["a","b","c"] -> "a, b, and c"
function spokenList(items) {
  if (items.length <= 1) return items.join('');
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items.at(-1)}`;
}

export function matchSpeech({ displayName, wishlist, budget, exchangeDate }) {
  const items = (wishlist?.items ?? []).map((s) => String(s).trim()).filter(Boolean);
  const note = String(wishlist?.note ?? '').trim();

  const opening =
    `Ho ho ho! You are the Secret Santa for ${displayName}. ` +
    `Spend up to ${budget} rupees, and swap gifts on ${spokenDate(exchangeDate)}. `;
  const closing = 'Shh. Keep it a secret!';

  // Add wishlist items while they fit, so the text never exceeds the limit.
  let room = MAX_SPEECH_CHARS - opening.length - closing.length - 80;
  const spoken = [];
  for (const item of items) {
    if (item.length + 2 > room) break;
    spoken.push(item);
    room -= item.length + 2;
  }
  let middle;
  if (spoken.length > 0) {
    const more = items.length - spoken.length;
    middle = `On their wishlist: ${spokenList(spoken)}${more > 0 ? `, and ${more} more` : ''}. `;
  } else if (items.length > 0) {
    middle = 'Their wishlist is long, so take a look on screen. ';
  } else if (!note) {
    middle = 'They have not written a wishlist yet, so trust your festive instincts. ';
  } else {
    middle = '';
  }
  if (note) {
    const noteText = `They added a note: ${note}. `;
    middle += noteText.length <= room ? noteText : 'They also left a note, so check the screen. ';
  }
  return opening + middle + closing;
}
