# AI tools used

| Tool | Who | Used for |
|---|---|---|
| Claude Code (Anthropic) | Ishan | Scaffolding the repo; the SAM template (DynamoDB, Cognito, HTTP API); all 8 Lambda functions; the draw algorithm and its unit tests; the smoke test script; reading CloudWatch logs to debug deploys; drafting README, draw.md, writeup and video script |
| Claude (Anthropic) | Harshita | Help building the React screens in `frontend/` (layout, components, styles, SVG art, the API client) |

How we used them: the AI drafted the code, and we reviewed it, ran it and tested it against the live API before each commit. The project plan, API contract and decisions live in [CLAUDE.md](../CLAUDE.md), which Claude Code reads at the start of every session. Every backend route was deployed and checked with `backend/scripts/smoke.sh` before we moved on.
