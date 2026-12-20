# CLAUDE.md: Secret Santa, Sorted (Winter Hacks 2026)


Claude Code reads this file at the start of every session. Keep it current: when a decision changes, update this file in the same commit.

## The event
- Winter Hacks by WeMakeDevs x AWS. Online. Theme: winter and the festive season.
- Runs Thu 17 Dec 2026, 8:00 AM IST to Sun 20 Dec 2026, midnight IST (form closes at midnight). There are no event days after 20 Dec.
- Team deadline: was 8:00 PM IST with a 2:00 PM code freeze; on Sun 20 Dec Ishan moved the team's own target past 8 PM (the event form still closes at midnight IST, so that is the hard limit).
- No project code may exist before Thu 17 Dec, 8:00 AM IST. Git history must match the event dates. Commit small and often.
- Submission: public GitHub repo, demo video under 3 minutes on YouTube (public or unlisted) that visibly shows AWS working, and a writeup (problem, build, where AWS fits, AI tools used).
- Judged on: idea and impact this season; built on AWS (mandatory to win); design and usability for someone outside the team; execution ("one feature that works beats five that almost do"); demo video.
- Credit every third-party library, template, font and icon in README.md. List every AI tool in docs/ai-tools.md. Claude Code is one of them.

## Team (two people)
- Ishan: captain. Owns everything except the React screens and the video recording: repo, AWS, SAM template, every Lambda, the draw algorithm, tests, deploys, README, writeup, submission. Works in this repo with Claude Code.
- Harshita: React screens in /frontend (branch harshita/screens, pull requests to main). Beginner. She is out from Sun 20 Dec afternoon, so Ishan records and edits the demo video. She gets AWS values (API URL, Cognito ids) from Ishan, never AWS keys.

## The app
A Secret Santa organiser for friend groups spread across cities. An organiser creates a group (name, budget in rupees, exchange date) and shares an invite link. Members sign in, join and write a private wishlist. The organiser marks off-limits pairs (a couple, siblings) and presses Draw. A Lambda computes a valid draw. Each member then sees only who they are gifting and that person's wishlist, never anyone else's pairing.

Flow: create group -> invite link -> join + wishlist -> off-limits pairs -> draw -> my match.

## Stack (region ap-southeast-2, Sydney)
- Infra as code: AWS SAM, one backend/template.yaml, deployed with `sam build && sam deploy`. Stack name `secret-santa`.
- Frontend: React (Vite) in /frontend, hosted on AWS Amplify Hosting, connected to the GitHub repo (main branch, app root frontend). Set up in the console, not in SAM. App id dk8hiufafklw9 (ap-southeast-2), live at https://main.dk8hiufafklw9.amplifyapp.com. Its one custom rule is Amplify's SPA rewrite: regex source matching paths without a file extension -> /index.html, status 200 (a plain /<*> 200 rule would rewrite the JS/CSS bundles too). Its exempt extension list is css|gif|ico|jpg|jpeg|js|png|txt|svg|woff|woff2|ttf|map|json|webp|mp3|wav|ogg (audio added Sun 20 Dec for frontend/public/music.mp3); a new static file type must be added there or it is served as index.html. `aws amplify update-app --custom-rules` replaces the whole list.
- Look: a cozy Christmas game lobby at night on every screen. frontend/src/scene.jsx draws the shared scene (sky, moon, stars, parallax hills, village, our tree/reindeer/Santa illustrations, sleigh across the moon). styles.css has frosted-glass panels with snow caps, chunky 3D buttons and gold accents. Fonts are Fredoka (headings) and Nunito Sans (body). Text is AA, and reduced motion turns off the animation and parallax.
- Sign-in: Amazon Cognito user pool + app client (email sign-in, no client secret), defined in the SAM template. The frontend uses aws-amplify v6 with the Authenticator UI.
- API: API Gateway HTTP API (AWS::Serverless::HttpApi) with a Cognito JWT authorizer as the default authorizer, and CORS for the Amplify domain and http://localhost:5173 with the Authorization and Content-Type headers and GET, POST, PUT, DELETE.
- Logic: AWS Lambda, Node.js 22 (nodejs22.x), ES modules (.mjs), AWS SDK v3 with @aws-sdk/lib-dynamodb DynamoDBDocumentClient. One function per route. Use SAM policy templates (DynamoDBReadPolicy, DynamoDBCrudPolicy) scoped to the table.
- Data: one DynamoDB table, on-demand billing.
- Logs: CloudWatch (automatic). Shown in the demo video.
- Voice: Amazon Polly (neural voice Kajal, en-IN) reads the caller's match aloud (getMatchVoice). IAM: polly:SynthesizeSpeech only (it has no resource to scope to).
- Gift ideas: Amazon Bedrock Converse with Claude Haiku through the inference profile au.anthropic.claude-haiku-5-5 (routes to ap-southeast-2 and ap-southeast-4), maxTokens 400, temperature 0.7. Code, IAM and smoke checks are in place but the function is created only with `sam deploy --parameter-overrides EnableGiftIdeas=true` (template Condition GiftIdeasEnabled), because the account cannot call Bedrock: Sat 19 Dec AccessDenied "account is being verified", then "Operation not allowed"; Sun 20 Dec, after AWS approved reduced-level access, every model still returns "Operation not allowed" (au. Haiku 5.5 and 4.5, apac. Nova Lite and Micro, in-region Nova Lite, global Nova 2 Lite) and get-foundation-model-availability shows authorizationStatus NOT_AUTHORIZED. If it starts working, note that the apac. Nova profiles also route to ap-south-1, which our SCP blocks; in-region amazon.nova-lite-v1:0 avoids that. Cutoff: if Bedrock is not working by Sat 19 Dec, 3:00 PM IST, drop it (this replaces the old noon rule). IAM: bedrock:InvokeModel on that profile, plus its foundation model in both regions only via that profile.

## API contract (do not change without telling Ishan and updating this file)
Every route needs the Cognito ID token in the Authorization header. The caller's id comes from event.requestContext.authorizer.jwt.claims.sub, never from the body. Errors are {"error": "message"} with 400, 403, 404, 409, 422, or 503 (an AWS AI service failed).

| Route | Lambda | Who | Body | Returns |
|---|---|---|---|---|
| POST /groups | createGroup | signed in, becomes organiser and member | {name, budget, exchangeDate, displayName} | {groupId, inviteCode} |
| POST /join | joinGroup | signed in | {inviteCode, displayName} | {groupId}; 409 if already a member or group already drawn |
| GET /groups | listMyGroups | signed in | none | [{groupId, name, isOrganiser, budget, exchangeDate, memberCount, drawn: boolean}], newest first (META read with one BatchGetItem; groups being deleted are left out) |
| GET /groups/{id} | getGroup | members | none | {name, budget, exchangeDate, status: "open"\|"drawn", isOrganiser, members: [{userId, displayName, hasWishlist (true only when the wishlist has at least 1 item)}], myWishlist: {items, note} (the caller's own), inviteCode (organiser only), exclusions: [{a, b}] (organiser only)}; 403 if not a member, 404 if no such group |
| PUT /groups/{id}/wishlist | saveWishlist | members, before the draw | {items: [string], note} | {ok: true}; items trimmed, blanks dropped, 1 to 20 items of up to 200 chars (400 "Add at least one gift idea" if none remain), note optional up to 500; 409 once drawn (one transaction conditional on META status = open) |
| POST /groups/{id}/exclusions | addExclusion | organiser | {a, b} | {ok: true} |
| POST /groups/{id}/draw | runDraw | organiser, 3+ members | none | {status: "drawn"}; 409 if drawn; 422 if no valid draw |
| GET /groups/{id}/my-match | getMyMatch | members | none | {giftee: {displayName, wishlist: {items, note}}, budget, exchangeDate}; 404 before the draw |
| GET /groups/{id}/my-match/voice | getMatchVoice | members | none | {contentType: "audio/mpeg", audioBase64} (Polly reads the match aloud); 403 not a member, 404 no group or before the draw, 503 if Polly fails |
| DELETE /groups/{id} | deleteGroup | organiser | none | 204, no body. Deletes META, every MEMBER# (and so their GSI1 rows), EXCL#, MATCH# and INVITE#; 403 not organiser, 404 no such group |
| GET /groups/{id}/gift-ideas | getGiftIdeas | members | none | {ideas: [{idea, why, approxPrice}]} (1 to 4 ideas, approxPrice integer rupees <= budget); 403 not a member, 404 no group or before the draw, 503 if Bedrock fails. NOT DEPLOYED until EnableGiftIdeas=true |

## DynamoDB table "SecretSanta"
String keys PK, SK. Index GSI1 on GSI1PK / GSI1SK (projection ALL) for "my groups".
- GROUP#<groupId> / META: name, budget, exchangeDate, organiserId, inviteCode, status ("open" | "drawn" | "deleting", the last only while deleteGroup runs, so joins and draws fail), memberCount (1 at create, +1 per join in the same transaction), createdAt
- GROUP#<groupId> / MEMBER#<userId>: displayName, wishlist {items, note}, joinedAt, groupName, isOrganiser, GSI1PK = USER#<userId>, GSI1SK = GROUP#<groupId>
- GROUP#<groupId> / EXCL#<a>#<b>: a, b (ids sorted so a pair is stored once)
- GROUP#<groupId> / MATCH#<santaId>: gifteeId
- INVITE#<code> / INVITE: groupId

## The draw (backend/lib/draw.mjs)
- `draw(memberIds, exclusions, randomInt = crypto.randomInt)` returns {santaId: gifteeId}. Pure function, no AWS code.
- Fewer than 3 members: throw an error with code NOT_ENOUGH_MEMBERS.
- Fisher-Yates shuffle with crypto.randomInt, then one circle (each gives to the next, last gives to first). If any pair is excluded in either direction, reshuffle. After 1000 attempts throw code IMPOSSIBLE (the API returns 422).
- Tests in backend/lib/draw.test.mjs with node:test: no self-gifting, giftees are a permutation, no excluded pair either way (1000 runs, 3 to 20 members), NOT_ENOUGH_MEMBERS, IMPOSSIBLE, single circle, repeatable with an injected random function. Run with `node --test "backend/lib/*.test.mjs"` (quoted glob; Node 22+ will not search a bare folder).
- runDraw: load MEMBER# and EXCL# items, call draw(), then write every MATCH# item and set META status to "drawn" in one TransactWriteItems, conditional on status = "open" AND memberCount = the number of members loaded (so a join mid-draw makes the draw fail with 409 instead of leaving someone out) (max 100 items per transaction, fine for groups up to 99). Never log who drew whom; log counts only.
- getMyMatch reads only MATCH#<callerId>, then the giftee's MEMBER# item and META.

## Repo layout
```
secret-santa-sorted/
  CLAUDE.md                this file
  README.md
  frontend/                React (Vite), Harshita
  backend/
    template.yaml          SAM: table, user pool, client, HTTP API, functions
    samconfig.toml         region ap-southeast-2, stack secret-santa, profile ishan-dev
    functions/<name>/index.mjs
    lib/                   http.mjs, auth.mjs, db.mjs, draw.mjs, deleteGroup.mjs, speech.mjs, giftIdeas.mjs + *.test.mjs
    scripts/smoke.sh       curl checks against the deployed API
    scripts/cleanup-smoke.mjs  deletes groups whose members are all smoke users (dry run unless --delete)
  docs/                    PROGRESS.md, draw.md, ai-tools.md, writeup.md, video-script.md
```
Shared code in backend/lib is reached from each function. Use SAM esbuild builds (Metadata BuildMethod: esbuild, Format: esm, OutExtension .js=.mjs) or put lib inside a Lambda layer; pick esbuild unless it fights back.

## Working rules for Claude Code
- Never read, print or ask for AWS access keys, ~/.aws/credentials, .env files or Cognito passwords. Use the existing AWS CLI profile. If a command needs a secret, stop and tell Ishan.
- Never commit .env, samconfig secrets, keys or tokens. .gitignore has .env, .aws-sam/, node_modules/ from the first commit.
- Ask before anything that deletes AWS resources, changes IAM outside the SAM template, or force-pushes.
- Prefer simple, working code over clever code. Whole files, not fragments.
- After each backend change: run `node --test "backend/lib/*.test.mjs"`, `sam validate --lint`, deploy, then the matching line of scripts/smoke.sh. Report the status code you got.
- When something fails, read the CloudWatch logs (`sam logs -n <Function> --stack-name secret-santa --tail`) before guessing.
- Ishan is learning Node.js backend and AWS. When you introduce a new AWS idea, explain it in two or three plain sentences.
- Anything that will take more than 2 hours: say so and offer a smaller cut.
- At the end of each working session, update docs/PROGRESS.md (see below) and commit.

## docs/PROGRESS.md (the sync log)
Ishan keeps a Claude project chat for planning. This file is how the two stay in sync. At the end of each day append:
```
## <date> end of day
Done: ...
Live: API URL, Amplify URL, which routes return 2xx on smoke test
Broken or skipped: ...
Decisions changed: ... (also updated in CLAUDE.md)
Tomorrow first: ...
Harshita needs: ...
```
Ishan pastes that block into the project chat. Decisions made in the project chat come back here as edits to this file.

## Current status
Update this line each day: Sun 20 Dec afternoon: 10 routes live in ap-southeast-2 (the 8 core + DELETE group + Polly voice), smoke 106/106; frontend restyled as a night game-lobby scene with gold accents; gift ideas still off (Bedrock not authorized); next: Ishan records the video, then submission (target past 8 PM, hard limit midnight IST).
