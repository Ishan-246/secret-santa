# Progress log

One block per day, appended at the end of each working session. Ishan pastes the latest block into the project chat.

## Fri 18 Dec 2026 end of day
Done: all 8 backend routes built, deployed and smoke-tested: createGroup, joinGroup, listMyGroups, getGroup (+ myWishlist), saveWishlist, addExclusion, getMyMatch, runDraw. scripts/smoke.sh covers every route with 3 test users, including 401/403/404/409/422 cases. Draw unit tests 8/8.
Live: API https://gu7saiuui9.execute-api.ap-southeast-2.amazonaws.com (ap-southeast-2). Amplify URL: not set up yet. Smoke: every route returns its expected 2xx; full suite passes.
Broken or skipped: Amplify Hosting not set up, so CORS only allows http://localhost:5173. No smoke check for "join after draw -> 409" (needs a 4th test user; the code path is the same transaction condition as the draw). sam build/deploy is slow on this machine (6-8 min); one deploy stalled before CloudFormation and was retried.
Decisions changed: region is ap-southeast-2 (Mumbai is blocked by an org policy). META has memberCount; runDraw's transaction is conditional on status = open AND memberCount = members drawn. getGroup returns myWishlist and exclusions as [{a, b}]. sam build runs with build_in_source = true (the default temp-folder build fails on Windows). Tests run with node --test "backend/lib/*.test.mjs". All in CLAUDE.md.
Tomorrow first: decide whether getGroup should return inviteCode to the organiser (today the code is only returned once, by createGroup, so the organiser cannot re-share the link later; needs a contract change). Then Amplify Hosting + add its domain to CORS.
Harshita needs: API URL above, UserPoolId ap-southeast-2_lGgVS8rNL, UserPoolClientId 1rkj89np7den8gt0h0vbfi8uc0, region ap-southeast-2. Every call sends the Cognito ID token in Authorization. Show a "waiting for the draw" state when my-match returns 404.
