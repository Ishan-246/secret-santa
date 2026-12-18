# Progress log

One block per day, appended at the end of each working session. Ishan pastes the latest block into the project chat.

## Fri 18 Dec 2026 end of day
Done: all 8 backend routes built, deployed and smoke-tested: createGroup, joinGroup, listMyGroups, getGroup (+ myWishlist), saveWishlist, addExclusion, getMyMatch, runDraw. scripts/smoke.sh covers every route with 3 test users, including 401/403/404/409/422 cases. Draw unit tests 8/8.
Live: API https://gu7saiuui9.execute-api.ap-southeast-2.amazonaws.com (ap-southeast-2). Amplify URL: not set up yet. Smoke: every route returns its expected 2xx; full suite passes.
Broken or skipped: Amplify Hosting not set up, so CORS only allows http://localhost:5173. No smoke check for "join after draw -> 409" (needs a 4th test user; the code path is the same transaction condition as the draw). sam build/deploy is slow on this machine (6-8 min); one deploy stalled before CloudFormation and was retried.
Decisions changed: region is ap-southeast-2 (Mumbai is blocked by an org policy). META has memberCount; runDraw's transaction is conditional on status = open AND memberCount = members drawn. getGroup returns myWishlist and exclusions as [{a, b}]. sam build runs with build_in_source = true (the default temp-folder build fails on Windows). Tests run with node --test "backend/lib/*.test.mjs". All in CLAUDE.md.
Tomorrow first: decide whether getGroup should return inviteCode to the organiser (today the code is only returned once, by createGroup, so the organiser cannot re-share the link later; needs a contract change). Then Amplify Hosting + add its domain to CORS.
Harshita needs: API URL above, UserPoolId ap-southeast-2_lGgVS8rNL, UserPoolClientId 1rkj89np7den8gt0h0vbfi8uc0, region ap-southeast-2. Every call sends the Cognito ID token in Authorization. Show a "waiting for the draw" state when my-match returns 404.

## Fri 18 Dec 2026 late session end (00:00 Sat 19 Dec)
Done: getGroup returns inviteCode to the organiser only (contract updated). smoke.sh extended: draw twice keeps every match unchanged (409 x2), non-organiser and non-member draw (403), my-match before the draw and after a failed 422 draw (404), and a full empty-wishlist section (empty, blank-only, null note, note-only, clear, bad shapes -> 400, draw with no wishlists). No bugs found. Drafted README.md, docs/draw.md, docs/writeup.md, docs/video-script.md (342 spoken words, about 2:40 with clicks; AWS console 1:30-2:20); docs/ai-tools.md now lists Claude for Harshita's frontend.
Live: API https://gu7saiuui9.execute-api.ap-southeast-2.amazonaws.com. Amplify URL: not set up yet. Smoke: full suite passes; all 8 routes return their expected 2xx.
Broken or skipped: join-after-draw 409 not smoke-tested (no 4th test user, by decision). Amplify Hosting not set up, so CORS only allows localhost:5173. README and writeup have placeholders for the Amplify URL and the YouTube link.
Decisions changed: getGroup returns inviteCode to the organiser only (in CLAUDE.md).
Tomorrow first: Amplify Hosting (main branch, app root frontend, env vars VITE_API_URL / VITE_USER_POOL_ID / VITE_USER_POOL_CLIENT_ID), then add the Amplify domain to CORS in template.yaml and deploy. Bedrock "Gift ideas" only if the full flow works on the live link by Sat 19 Dec 12:00 PM IST.
Harshita needs: every route is live, so move all functions in src/api.js from FAKE to REAL. getGroup now returns inviteCode for the organiser. Her frontend README says VITE_REGION=ap-south-1; it should be ap-southeast-2. Record the video with docs/video-script.md.
