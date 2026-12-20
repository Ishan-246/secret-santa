# Secret Santa, Sorted: writeup

Winter Hacks 2026 (WeMakeDevs x AWS) · Team: Ishan Dadape (captain, backend, video) and Harshita (frontend)

**Live app:** [https://main.dk8hiufafklw9.amplifyapp.com](https://main.dk8hiufafklw9.amplifyapp.com) · **Demo video:** [https://youtu.be/At3PkMqkQfI](https://youtu.be/At3PkMqkQfI) · **Code:** [github.com/Ishan-246/secret-santa](https://github.com/Ishan-246/secret-santa)

## The problem

Every December, friend groups that have scattered across cities (college friends, cousins, old flatmates) try to run a Secret Santa over a group chat. It usually goes wrong in the same three ways:

- **Someone has to draw the names, so that person knows every pairing.** The surprise is gone for the organiser, or the group falls back on a random-name website that can't handle couples.
- **Couples and siblings draw each other**, and the group has to redraw in the chat, which reveals even more.
- **Details get lost.** What's the budget? When are we exchanging? What does my person actually want? It's buried 400 messages up.

## What we built

**Secret Santa, Sorted** is a web app that runs the whole exchange privately:

1. An organiser creates a group: name, budget in rupees, exchange date. They get an invite link to share.
2. Friends sign in with their email, join with the link and write a private wishlist (up to 20 items and a note, like a size or "no more mugs").
3. The organiser marks off-limits pairs (a couple, two siblings) and presses **Draw**.
4. Each person opens the app and sees **only** who they are gifting, that person's wishlist, the budget and the date. Nobody else's pairing is ever sent to their browser, the organiser's included. A **🔊 Hear my match** button has Amazon Polly read it aloud in an Indian English voice.
5. After the exchange, the organiser can delete the group, which removes every member, wishlist, pair, match and the invite code.

The draw is a Fisher-Yates shuffle with cryptographic randomness, arranged into one gift circle and reshuffled whenever it breaks an off-limits rule. If the rules make a draw impossible, the organiser gets a clear message instead of a broken result. Why this is fair: [draw.md](draw.md).

## How we built it

- **Backend (Ishan):** 10 small Lambda functions in Node.js 22, one per API route, plus shared code for HTTP, auth, DynamoDB and the draw. All infrastructure is in one AWS SAM template and deploys with `sam build && sam deploy`.
- **Frontend (Harshita):** React + Vite with the Amplify sign-in screen, festive SVG art we drew ourselves (a night-time village scene behind every screen), and the Fredoka and Nunito Sans fonts.
- **Testing:** unit tests for the draw (1000 random draws for groups of 3 to 20 members, impossible rules, single circle, repeatable with a seeded random function), plus a smoke test script that signs in three real Cognito test users and runs every route against the live API. It covers the happy path and every error code: 401, 403, 404, 409 and 422.
- **Working method:** we fixed the API contract on day 1 and kept it in `CLAUDE.md`. That let Harshita build screens against fake data with the exact real shapes, then switch to each route as it went live.

## Where AWS fits, service by service

| Service | What it does in our app |
|---|---|
| **Amazon Cognito** | User pool with email sign-in. The frontend uses the Amplify Authenticator. Every API call carries the user's Cognito ID token, and the user's id (`sub`) comes from the verified token, never from anything the browser sends. |
| **Amazon API Gateway (HTTP API)** | The public HTTPS front door for our routes. A JWT authorizer checks the Cognito token on every route before any code runs, so requests without a valid token get a 401 and never reach a Lambda. CORS allows only our frontend origins. |
| **AWS Lambda** | One Node.js 22 function per route (createGroup, joinGroup, listMyGroups, getGroup, saveWishlist, addExclusion, runDraw, getMyMatch, getMatchVoice, deleteGroup, and getGiftIdeas once Bedrock is on), bundled with esbuild. Each has its own IAM role limited to our one table. The read-only routes get read-only access. |
| **Amazon DynamoDB** | One on-demand table with a single-table design: group details, members and wishlists, off-limits pairs, matches and invite codes. A secondary index (GSI1) answers "which groups am I in?" with one query. **The draw is saved in one `TransactWriteItems` call:** every match plus the status change, all or nothing, and only if the group is still open with the same member count. Pressing Draw twice can't produce two draws, and a friend joining at the same moment can't end up without a match. Joining uses a transaction too, so the member count is always exact. |
| **AWS Amplify Hosting** | Builds and hosts the React app straight from our GitHub repo on every push to `main`, at [https://main.dk8hiufafklw9.amplifyapp.com](https://main.dk8hiufafklw9.amplifyapp.com). A rewrite rule sends app paths such as invite links (`/join/...`) to `index.html` with status 200, so deep links work. |
| **Amazon Polly** | Reads the caller's match aloud: "You are the Secret Santa for Asha. Spend up to 800 rupees…", with the neural voice Kajal (Indian English). The Lambda builds the sentence from the match, Polly returns an MP3, and the app plays it. Its IAM role may call only `polly:SynthesizeSpeech`. |
| **Amazon Bedrock** | **Gift ideas:** Claude Haiku (via the `au.` cross-region inference profile, Sydney and Melbourne) suggests four gifts within the budget from the giftee's wishlist, as JSON that the Lambda validates before sending (`{idea, why, approxPrice}`, nothing over budget). The giftee's name is never sent to the model, and the prompt treats the wishlist as hints, not instructions. IAM allows `bedrock:InvokeModel` on that one profile and its model only. The function, its IAM and its smoke checks are written and the parsing is unit tested, but it is **not live**: our new account was still not authorized to call any Bedrock model when we submitted, so a template condition keeps it out of the deployed stack. |
| **Amazon CloudWatch Logs** | Every Lambda writes JSON logs. We used them to debug deploys, and the draw function deliberately logs only counts (members, off-limits pairs), never who drew whom. |
| **AWS SAM / CloudFormation** | The table, user pool, app client, HTTP API, functions and their IAM roles are all in one template, so anyone can recreate the backend with two commands. |
| **AWS IAM** | SAM policy templates (`DynamoDBReadPolicy`, `DynamoDBCrudPolicy`) scoped to the single table, plus one Polly action for the voice function and one Bedrock model for gift ideas. No function can touch anything else. |

Region: ap-southeast-2 (Sydney).

## Privacy by design

- The pairing for a member is stored as one item (`MATCH#<their id>`). The "my match" route reads only the caller's own item, so there is no code path that returns someone else's pairing.
- The organiser can see the member list, the off-limits pairs and who has written a wishlist, but not the matches.
- Wishlists are visible only to their owner and, after the draw, to that person's Secret Santa. They lock at the draw (the API returns 409), so the list a Santa shops from can't change under them.

## Challenges

- **Region:** we planned for Mumbai (ap-south-1), but an organisation policy blocks it on our account, so we moved to Sydney on day 2.
- **Building on Windows:** SAM's default build failed while cleaning up a temporary copy of esbuild, and one deploy went out with unbundled code. CloudWatch showed the error (`Cannot find module 'index'`) right away. We switched to building in place and now only deploy after a successful build.
- **Bedrock on a brand-new account:** AWS was still verifying our new account, and even after it approved reduced-level access, every model (Claude Haiku and Amazon Nova) answered "Operation not allowed". Rather than demo something half-working, we kept gift ideas behind a template condition (`EnableGiftIdeas`): it goes live with one redeploy when access arrives.
- **Race conditions in the draw:** what if someone joins while the organiser presses Draw? We added a member count that joining increments inside a transaction, and the draw transaction checks it.

## AI tools used

- **Built with Claude Code (AI coding assistant)** by Anthropic, used by Ishan for the backend and the final frontend restyle: scaffolding, the SAM template, all Lambda functions, the draw and its tests, the smoke test script, debugging from CloudWatch logs, and drafts of these docs.
- **Claude** (Anthropic), used by Harshita for the frontend React screens.

We reviewed and tested everything the AI produced. Each backend route was deployed and checked against the live API before the next one was started. Details: [ai-tools.md](ai-tools.md).

## Credits

- Music: Christmas Lofi by zephiramusic (Pixabay)
- Fonts: Fredoka and Nunito Sans (SIL Open Font License 1.1)
- Full list of libraries and assets: [README.md](../README.md)

## What's next

- Reminder emails before the exchange date.
- Letting the organiser remove an off-limits pair or a member before the draw.
