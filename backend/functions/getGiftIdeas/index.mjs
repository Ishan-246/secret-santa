// GET /groups/{id}/gift-ideas
// Amazon Bedrock (Claude Haiku) suggests 4 gifts for the caller's giftee,
// within the group budget, from the giftee's wishlist and note.
// Returns {ideas: [{idea, why, approxPrice}]}. 404 no group, 403 not a member,
// 404 before the draw, 503 if Bedrock fails or replies with nothing usable.
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import { handler, json, groupIdParam, HttpError } from '../../lib/http.mjs';
import { getCallerId } from '../../lib/auth.mjs';
import { loadMyMatch } from '../../lib/db.mjs';
import { SYSTEM_PROMPT, giftPrompt, parseGiftIdeas } from '../../lib/giftIdeas.mjs';

const bedrock = new BedrockRuntimeClient({});
const MODEL_ID = process.env.MODEL_ID; // an inference profile id, e.g. au.anthropic.claude-haiku-5-5
const UNAVAILABLE = 'Gift ideas are taking a snow day. Please try again in a minute.';

async function converse(prompt, withTemperature) {
  return bedrock.send(
    new ConverseCommand({
      modelId: MODEL_ID,
      system: [{ text: SYSTEM_PROMPT }],
      messages: [{ role: 'user', content: [{ text: prompt }] }],
      inferenceConfig: withTemperature ? { maxTokens: 400, temperature: 0.7 } : { maxTokens: 400 },
    }),
  );
}

export const lambdaHandler = handler(async (event) => {
  const userId = getCallerId(event);
  const groupId = groupIdParam(event);
  const { meta, giftee } = await loadMyMatch(groupId, userId);

  const prompt = giftPrompt({ budget: meta.budget, items: giftee.wishlist.items, note: giftee.wishlist.note });

  let res;
  try {
    try {
      res = await converse(prompt, true);
    } catch (err) {
      // Some newer models reject a temperature setting: retry once without it.
      if (err.name !== 'ValidationException' || !/temperature/i.test(err.message)) throw err;
      res = await converse(prompt, false);
    }
  } catch (err) {
    // Error type only: never log the wishlist or the reply.
    console.error(JSON.stringify({ level: 'error', msg: 'bedrock failed', name: err.name }));
    throw new HttpError(503, UNAVAILABLE);
  }

  const text = (res.output?.message?.content ?? []).map((c) => c.text ?? '').join('');
  let ideas;
  try {
    ideas = parseGiftIdeas(text, meta.budget);
  } catch (err) {
    console.error(JSON.stringify({ level: 'error', msg: 'unusable model reply', reason: err.message, stopReason: res.stopReason }));
    throw new HttpError(503, UNAVAILABLE);
  }

  console.log(
    JSON.stringify({
      level: 'info',
      msg: 'gift ideas ready',
      ideas: ideas.length,
      inputTokens: res.usage?.inputTokens,
      outputTokens: res.usage?.outputTokens,
    }),
  );
  return json(200, { ideas });
});
