# Secret Santa, Sorted

A Secret Santa organiser for friend groups spread across cities. Built for Winter Hacks 2026 (WeMakeDevs x AWS).

An organiser creates a group (name, budget in rupees, exchange date) and shares an invite link. Members sign in, join and write a private wishlist. The organiser marks off-limits pairs (a couple, siblings) and presses Draw. A Lambda computes a valid draw. Each member then sees only who they are gifting and that person's wishlist.

## Status
Work in progress. See [docs/PROGRESS.md](docs/PROGRESS.md).

## Architecture
- Frontend: React (Vite) on AWS Amplify Hosting
- Sign-in: Amazon Cognito
- API: Amazon API Gateway HTTP API with a Cognito JWT authorizer
- Logic: AWS Lambda (Node.js 22)
- Data: Amazon DynamoDB
- Infra as code: AWS SAM (`backend/template.yaml`), region ap-southeast-2 (Sydney)

## Run the backend tests
```
node --test "backend/lib/*.test.mjs"
```

## Deploy the backend
```
cd backend
sam build
sam deploy
```

## Team
- Ishan: backend, AWS, draw algorithm
- Harshita: React screens, demo video

## Credits
Third-party libraries, templates, fonts and icons are listed here as they are added.
- AWS SDK for JavaScript v3 (Apache-2.0)
- esbuild (MIT), used by SAM to bundle Lambdas

AI tools used: see [docs/ai-tools.md](docs/ai-tools.md).
