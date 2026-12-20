# Secret Santa, Sorted

**A Secret Santa organiser for friend groups spread across cities.** Built in four days for Winter Hacks 2026 (WeMakeDevs x AWS).

Running Secret Santa over a group chat means one person draws the names and so knows every pairing, couples end up gifting each other, and someone always asks "wait, what's the budget again?" Secret Santa, Sorted fixes all three:

1. The **organiser** creates a group with a name, a budget in rupees and an exchange date, then shares the invite link.
2. **Friends** sign in, join and write a private wishlist.
3. The organiser marks **off-limits pairs** (a couple, siblings) and presses **Draw**.
4. A Lambda computes a fair draw. **Each person sees only who they are gifting and that person's wishlist.** Nobody, not even the organiser, sees anyone else's pairing. Amazon Polly can read your match aloud.
5. After the exchange, the organiser can delete the group and everything in it.

Live app: **[https://main.dk8hiufafklw9.amplifyapp.com](https://main.dk8hiufafklw9.amplifyapp.com)** · Demo video: **[https://youtu.be/At3PkMqkQfI](https://youtu.be/At3PkMqkQfI)** · Writeup: [docs/writeup.md](docs/writeup.md)

## Architecture

```
Browser (React + Vite, on AWS Amplify Hosting)
   |  sign in with email                    -> Amazon Cognito user pool
   |  HTTPS + Cognito ID token
   v
Amazon API Gateway HTTP API  (JWT authorizer checks the token on every route)
   |
   v
AWS Lambda, Node.js 22, one function per route
   |                \
   v                 -> Amazon Polly (reads your match aloud)
Amazon DynamoDB,     -> Amazon Bedrock, Claude Haiku (gift ideas; switched on once Bedrock access is approved)
one table "SecretSanta" (on-demand)
   + Amazon CloudWatch Logs for every function
```

Everything in the backend is defined in one AWS SAM template, [`backend/template.yaml`](backend/template.yaml), and deployed to **ap-southeast-2 (Sydney)**.

## API

Every route needs the Cognito ID token in the `Authorization` header. Errors are `{"error": "message"}` with 400, 403, 404, 409, 422, or 503 when Polly or Bedrock is unavailable.

| Route | Who | Does |
|---|---|---|
| `POST /groups` | signed in | create a group; you become organiser → `{groupId, inviteCode}` |
| `POST /join` | signed in | join with an invite code → `{groupId}` |
| `GET /groups` | signed in | your groups → `[{groupId, name, isOrganiser, budget, exchangeDate, memberCount, drawn}]` |
| `GET /groups/{id}` | members | group details, members, your own wishlist; organiser also gets `inviteCode` and off-limits pairs |
| `PUT /groups/{id}/wishlist` | members | save your wishlist `{items, note}`: 1 to 20 ideas; locked (409) once names are drawn |
| `POST /groups/{id}/exclusions` | organiser | mark two members as off-limits `{a, b}` |
| `POST /groups/{id}/draw` | organiser | run the draw (3+ members) |
| `GET /groups/{id}/my-match` | members | who you are gifting and their wishlist (404 before the draw) |
| `GET /groups/{id}/my-match/voice` | members | `{contentType, audioBase64}`: an MP3 of Amazon Polly reading your match (404 before the draw) |
| `DELETE /groups/{id}` | organiser | deletes the group and everything in it; 204 |
| `GET /groups/{id}/gift-ideas` | members | `{ideas: [{idea, why, approxPrice}]}` from Amazon Bedrock, within budget (404 before the draw). Deployed only with `EnableGiftIdeas=true` |

The full contract is in [CLAUDE.md](CLAUDE.md#api-contract-do-not-change-without-telling-ishan-and-updating-this-file).

## The draw

A Fisher-Yates shuffle using `crypto.randomInt`, arranged into a single gift circle. If the circle breaks an off-limits rule, it is thrown away and reshuffled (up to 1000 times). The result is saved in one DynamoDB transaction, so a group can only be drawn once. Why this is fair: [docs/draw.md](docs/draw.md).

## Repo layout

```
backend/
  template.yaml            SAM: table, Cognito, HTTP API, Lambdas, IAM
  samconfig.toml           stack secret-santa, region ap-southeast-2
  functions/<route>/       one Lambda per route
  lib/                     shared code: http, auth, db, draw, deleteGroup, speech, giftIdeas (+ tests)
  scripts/smoke.sh         end-to-end checks against the live API
  scripts/cleanup-smoke.mjs  removes groups made only by the smoke-test users
frontend/                  React (Vite) app (branch harshita/screens)
docs/                      draw.md, writeup.md, video-script.md, ai-tools.md, PROGRESS.md
```

## Run it yourself

You need Node.js 22+, the AWS CLI, the AWS SAM CLI and an AWS account.

**Backend tests** (no AWS needed):
```
node --test "backend/lib/*.test.mjs"
```

**Deploy the backend:**
```
cd backend
npm install
sam build
sam deploy          # uses samconfig.toml; change the profile there to your own
```
The stack outputs `ApiUrl`, `UserPoolId` and `UserPoolClientId`.

**Smoke test the live API** (Git Bash or any bash). Create three Cognito test users with one shared permanent password, set `SMOKE_EMAIL`, `SMOKE_EMAIL_2`, `SMOKE_EMAIL_3` and `SMOKE_PASSWORD`, then:
```
bash backend/scripts/smoke.sh            # every route
bash backend/scripts/smoke.sh runDraw    # one route
```

**Frontend:** in `frontend/`, create a `.env` with `VITE_API_URL`, `VITE_USER_POOL_ID` and `VITE_USER_POOL_CLIENT_ID` from the stack outputs, then run `npm install` and `npm run dev`. It opens on http://localhost:5173.

## Team

- **Ishan Dadape**: backend, AWS, draw algorithm, tests, deploys, docs
- **Harshita**: React screens

## Credits

Libraries:
- [AWS SDK for JavaScript v3](https://github.com/aws/aws-sdk-js-v3) (`@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`): Apache-2.0
- [esbuild](https://esbuild.github.io/), used by SAM to bundle each Lambda: MIT
- [AWS Amplify JS](https://github.com/aws-amplify/amplify-js) (`aws-amplify`) and [Amplify UI](https://github.com/aws-amplify/amplify-ui) (`@aws-amplify/ui-react`, the sign-in screen): Apache-2.0
- [React](https://react.dev/) and React DOM: MIT
- [React Router](https://reactrouter.com/) (`react-router-dom`): MIT
- [Vite](https://vite.dev/) and `@vitejs/plugin-react`: MIT

Fonts, loaded from Google Fonts:
- [Fredoka](https://fonts.google.com/specimen/Fredoka) by Milena Brandão: SIL Open Font License 1.1
- [Nunito Sans](https://fonts.google.com/specimen/Nunito+Sans) by Vernon Adams, Jacques Le Bailly and others: SIL Open Font License 1.1

Music: Christmas Lofi by zephiramusic (Pixabay), played on the 🔊 toggle (`frontend/public/music.mp3`). The gift-open chime is generated in the browser with the Web Audio API, so it needs no sound file.

Art and icons: the festive illustrations and icons are original SVG drawn for this project. No icon library or stock images are used.

AI tools: Claude Code (Ishan, backend) and Claude (Harshita, frontend). Details in [docs/ai-tools.md](docs/ai-tools.md).
