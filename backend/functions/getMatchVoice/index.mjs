// GET /groups/{id}/my-match/voice
// Amazon Polly reads the caller's match aloud: giftee, budget, date, wishlist.
// Returns {contentType: "audio/mpeg", audioBase64}. Same rules as my-match:
// 404 no group, 403 not a member, 404 before the draw. 503 if Polly fails.
import { PollyClient, SynthesizeSpeechCommand } from '@aws-sdk/client-polly';
import { handler, json, groupIdParam, HttpError } from '../../lib/http.mjs';
import { getCallerId } from '../../lib/auth.mjs';
import { loadMyMatch } from '../../lib/db.mjs';
import { matchSpeech } from '../../lib/speech.mjs';

const polly = new PollyClient({});
const VOICE_ID = process.env.VOICE_ID ?? 'Kajal'; // neural, Indian English

export const lambdaHandler = handler(async (event) => {
  const userId = getCallerId(event);
  const groupId = groupIdParam(event);
  const { meta, giftee } = await loadMyMatch(groupId, userId);

  const text = matchSpeech({ ...giftee, budget: meta.budget, exchangeDate: meta.exchangeDate });

  let audio;
  try {
    const res = await polly.send(
      new SynthesizeSpeechCommand({
        Engine: 'neural',
        VoiceId: VOICE_ID,
        LanguageCode: 'en-IN',
        OutputFormat: 'mp3',
        TextType: 'text',
        Text: text,
      }),
    );
    audio = Buffer.from(await res.AudioStream.transformToByteArray());
  } catch (err) {
    // Log the error type only: the text contains the giftee's name and wishlist.
    console.error(JSON.stringify({ level: 'error', msg: 'polly failed', name: err.name }));
    throw new HttpError(503, 'The voice is not available right now. Please try again in a minute.');
  }

  console.log(JSON.stringify({ level: 'info', msg: 'voice ready', chars: text.length, bytes: audio.length }));
  return json(200, { contentType: 'audio/mpeg', audioBase64: audio.toString('base64') });
});
