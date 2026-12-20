#!/usr/bin/env bash
# Smoke tests against the deployed API.
#
# Usage (Git Bash, repo root):
#   bash backend/scripts/smoke.sh               # every check
#   bash backend/scripts/smoke.sh joinGroup     # one route's checks
#
# Settings, read from this shell's environment or, on Windows, from your user
# environment variables (so they work from any terminal):
#   SMOKE_EMAIL     test user 1 (organiser in the tests)
#   SMOKE_EMAIL_2   test user 2
#   SMOKE_EMAIL_3   test user 3
#   SMOKE_PASSWORD  one password shared by the three test users; never printed
# Each user must exist in the pool with a permanent password.
#
# Every section is self-contained: it creates its own fresh groups, so you can
# run any one section on its own. Needs: aws CLI, curl, node.

set -euo pipefail

PROFILE="${AWS_PROFILE:-ishan-dev}"
REGION="${AWS_REGION:-ap-southeast-2}"
STACK="${STACK_NAME:-secret-santa}"
ONLY="${1:-all}"

# ---------- settings and AWS ----------

setting() {
  local name="$1" value="${!1:-}"
  if [ -z "$value" ] && command -v powershell.exe >/dev/null 2>&1; then
    value="$(powershell.exe -NoProfile -Command "[Environment]::GetEnvironmentVariable('$name','User')" | tr -d '\r')"
  fi
  if [ -z "$value" ]; then
    echo "Missing setting $name (see the top of this script)" >&2
    exit 1
  fi
  printf '%s' "$value"
}

aws_() { aws --profile "$PROFILE" --region "$REGION" "$@" | tr -d '\r'; }

output() {
  aws_ cloudformation describe-stacks --stack-name "$STACK" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text
}

API_URL="$(output ApiUrl)"
POOL_ID="$(output UserPoolId)"
CLIENT_ID="$(output UserPoolClientId)"
PASSWORD="$(setting SMOKE_PASSWORD)"
echo "API: $API_URL"

# ---------- tokens (fetched only when a check needs that user) ----------

TOKEN_1="" TOKEN_2="" TOKEN_3=""
USER_1="" USER_2="" USER_3=""

# Builds the auth parameters with node so the password is never echoed and
# special characters are escaped.
login() {
  local n="$1" email_var="SMOKE_EMAIL" token_var="TOKEN_$1" user_var="USER_$1"
  [ -n "${!token_var}" ] && return 0
  [ "$n" != 1 ] && email_var="SMOKE_EMAIL_$n"
  local email params token
  email="$(setting "$email_var")"
  params="$(SMOKE_U="$email" SMOKE_P="$PASSWORD" node -e 'process.stdout.write(JSON.stringify({USERNAME: process.env.SMOKE_U, PASSWORD: process.env.SMOKE_P}))')"
  token="$(aws_ cognito-idp admin-initiate-auth --user-pool-id "$POOL_ID" --client-id "$CLIENT_ID" \
    --auth-flow ADMIN_USER_PASSWORD_AUTH --auth-parameters "$params" \
    --query 'AuthenticationResult.IdToken' --output text)"
  if [ -z "$token" ] || [ "$token" = "None" ]; then
    echo "Could not sign in test user $n. Is the password permanent? (admin-set-user-password --permanent)" >&2
    exit 1
  fi
  printf -v "$token_var" '%s' "$token"
  printf -v "$user_var" '%s' "$(node -e 'const p=process.argv[1].split(".")[1]; process.stdout.write(JSON.parse(Buffer.from(p,"base64url")).sub)' "$token")"
}

# ---------- HTTP ----------

BODY_FILE="$(mktemp)"
trap 'rm -f "$BODY_FILE"' EXIT
FAILURES=0
STATUS=""

# call <user 1|2|3|none|bad> <method> <path> [json body]  -> sets STATUS, body in BODY_FILE
call() {
  local who="$1" method="$2" path="$3" body="${4:-}"
  local args=(-s -o "$BODY_FILE" -w '%{http_code}' -X "$method" "$API_URL$path")
  if [ "$who" = bad ]; then
    args+=(-H "Authorization: not-a-real-token")
  elif [ "$who" != none ]; then
    login "$who"
    local token_var="TOKEN_$who"
    args+=(-H "Authorization: ${!token_var}")
  fi
  if [ -n "$body" ]; then args+=(-H 'Content-Type: application/json' --data "$body"); fi
  STATUS="$(curl "${args[@]}")"
}

body() { cat "$BODY_FILE"; }

# Reads a field from the last response, e.g. field groupId, field giftee.displayName
field() {
  node -e '
    const fs = require("fs");
    let v = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    for (const k of process.argv[2].split(".")) v = v == null ? undefined : v[k];
    process.stdout.write(v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v));
  ' "$BODY_FILE" "$1"
}

# check <label> <expected status> <user> <method> <path> [json body] [text the body must contain]
check() {
  local label="$1" expected="$2" contains="${7:-}"
  call "$3" "$4" "$5" "${6:-}"
  if [ "$STATUS" != "$expected" ]; then
    echo "FAIL $label: got $STATUS, expected $expected: $(body)"
    FAILURES=$((FAILURES + 1))
  elif [ -n "$contains" ] && ! grep -qF -- "$contains" "$BODY_FILE"; then
    echo "FAIL $label: $STATUS but body is missing '$contains': $(body)"
    FAILURES=$((FAILURES + 1))
  else
    echo "PASS $label: $STATUS $(body | head -c 300)"
  fi
}

# Setup step: like call, but stops the script if the status is wrong.
must() {
  local expected="$1"
  shift
  call "$@"
  if [ "$STATUS" != "$expected" ]; then
    echo "SETUP FAILED: $2 $3 got $STATUS, expected $expected: $(body)" >&2
    exit 1
  fi
}

# new_group <name>: user 1 creates a group. Sets GROUP and CODE.
new_group() {
  must 201 1 POST /groups "{\"name\":\"$1\",\"budget\":500,\"exchangeDate\":\"2026-12-25\",\"displayName\":\"Smoke One\"}"
  GROUP="$(field groupId)"
  CODE="$(field inviteCode)"
}

# join <user> <invite code>
join() { must 200 "$1" POST /join "{\"inviteCode\":\"$2\",\"displayName\":\"Smoke $1\"}"; }

run() { [ "$ONLY" = "all" ] || [ "$ONLY" = "$1" ]; }

NO_SUCH_GROUP="00000000-0000-4000-8000-000000000000"

# ---------- checks, one section per route ----------

if run noauth; then
  check "no token -> 401" 401 none POST /groups '{}'
  check "garbage token -> 401" 401 bad POST /groups '{}'
fi

if run createGroup; then
  check "createGroup" 201 1 POST /groups '{"name":"Smoke Test Group","budget":500,"exchangeDate":"2026-12-25","displayName":"Smoke One"}' inviteCode
  check "createGroup bad budget -> 400" 400 1 POST /groups '{"name":"Smoke Test Group","budget":-1,"exchangeDate":"2026-12-25","displayName":"Smoke One"}'
fi

if run joinGroup; then
  new_group "Smoke Join"
  check "joinGroup" 200 2 POST /join "{\"inviteCode\":\"$CODE\",\"displayName\":\"Smoke 2\"}" "$GROUP"
  check "joinGroup lowercase code" 200 3 POST /join "{\"inviteCode\":\"$(echo "$CODE" | tr 'A-Z' 'a-z')\",\"displayName\":\"Smoke 3\"}" "$GROUP"
  check "joinGroup again -> 409" 409 2 POST /join "{\"inviteCode\":\"$CODE\",\"displayName\":\"Smoke 2\"}"
  check "joinGroup organiser rejoins -> 409" 409 1 POST /join "{\"inviteCode\":\"$CODE\",\"displayName\":\"Smoke One\"}"
  check "joinGroup unknown code -> 404" 404 2 POST /join '{"inviteCode":"NOSUCHCODE","displayName":"Smoke 2"}'
  check "joinGroup no displayName -> 400" 400 2 POST /join "{\"inviteCode\":\"$CODE\"}"
fi

if run listMyGroups; then
  new_group "Smoke List"
  join 2 "$CODE"
  check "listMyGroups organiser" 200 1 GET /groups "{\"groupId\":\"$GROUP\",\"name\":\"Smoke List\",\"isOrganiser\":true,\"budget\":500,\"exchangeDate\":\"2026-12-25\",\"memberCount\":2,\"drawn\":false}"
  check "listMyGroups member" 200 2 GET /groups "{\"groupId\":\"$GROUP\",\"name\":\"Smoke List\",\"isOrganiser\":false,\"budget\":500,\"exchangeDate\":\"2026-12-25\",\"memberCount\":2,\"drawn\":false}"
  call 3 GET /groups
  if [ "$STATUS" = 200 ] && ! grep -qF "$GROUP" "$BODY_FILE"; then
    echo "PASS listMyGroups non-member does not see the group: 200"
  else
    echo "FAIL listMyGroups non-member: got $STATUS, or the group is listed"
    FAILURES=$((FAILURES + 1))
  fi
fi

if run getGroup; then
  new_group "Smoke Get"
  join 2 "$CODE"
  check "getGroup organiser" 200 1 GET "/groups/$GROUP" '"exclusions":[]'
  check "getGroup has myWishlist" 200 1 GET "/groups/$GROUP" '"myWishlist":{"items":[],"note":""}'
  check "getGroup organiser sees inviteCode" 200 1 GET "/groups/$GROUP" "\"inviteCode\":\"$CODE\""
  check "getGroup member" 200 2 GET "/groups/$GROUP" '"isOrganiser":false'
  if grep -qF '"exclusions"' "$BODY_FILE"; then
    echo "FAIL getGroup member must not see exclusions"
    FAILURES=$((FAILURES + 1))
  fi
  if grep -qF '"inviteCode"' "$BODY_FILE"; then
    echo "FAIL getGroup member must not see inviteCode"
    FAILURES=$((FAILURES + 1))
  fi
  check "getGroup non-member -> 403" 403 3 GET "/groups/$GROUP"
  check "getGroup unknown group -> 404" 404 1 GET "/groups/$NO_SUCH_GROUP"
  check "getGroup not a group id -> 404" 404 1 GET "/groups/not-a-group"
fi

if run saveWishlist; then
  new_group "Smoke Wishlist"
  join 2 "$CODE"
  check "saveWishlist" 200 2 PUT "/groups/$GROUP/wishlist" '{"items":["Woollen socks","  ","A good book"],"note":"Size M"}' '"ok":true'
  check "saveWishlist shows in myWishlist" 200 2 GET "/groups/$GROUP" '"myWishlist":{"items":["Woollen socks","A good book"],"note":"Size M"}'
  check "saveWishlist shows hasWishlist" 200 1 GET "/groups/$GROUP" '"displayName":"Smoke 2","hasWishlist":true'
  check "saveWishlist non-member -> 403" 403 3 PUT "/groups/$GROUP/wishlist" '{"items":["x"],"note":""}'
  check "saveWishlist items not a list -> 400" 400 2 PUT "/groups/$GROUP/wishlist" '{"items":"socks","note":""}'
  check "saveWishlist unknown group -> 404" 404 2 PUT "/groups/$NO_SUCH_GROUP/wishlist" '{"items":["x"],"note":""}'
fi

if run addExclusion; then
  new_group "Smoke Exclusion"
  join 2 "$CODE"
  login 1; login 2; login 3
  check "addExclusion" 200 1 POST "/groups/$GROUP/exclusions" "{\"a\":\"$USER_2\",\"b\":\"$USER_1\"}" '"ok":true'
  check "addExclusion same pair again" 200 1 POST "/groups/$GROUP/exclusions" "{\"a\":\"$USER_1\",\"b\":\"$USER_2\"}"
  pair="$(printf '%s\n%s\n' "$USER_1" "$USER_2" | LC_ALL=C sort)"
  check "addExclusion stored once, sorted" 200 1 GET "/groups/$GROUP" "\"exclusions\":[{\"a\":\"$(echo "$pair" | head -1)\",\"b\":\"$(echo "$pair" | tail -1)\"}]"
  check "addExclusion not organiser -> 403" 403 2 POST "/groups/$GROUP/exclusions" "{\"a\":\"$USER_1\",\"b\":\"$USER_2\"}"
  check "addExclusion same person -> 400" 400 1 POST "/groups/$GROUP/exclusions" "{\"a\":\"$USER_1\",\"b\":\"$USER_1\"}"
  check "addExclusion non-member id -> 400" 400 1 POST "/groups/$GROUP/exclusions" "{\"a\":\"$USER_1\",\"b\":\"$USER_3\"}"
  check "addExclusion unknown group -> 404" 404 1 POST "/groups/$NO_SUCH_GROUP/exclusions" "{\"a\":\"$USER_1\",\"b\":\"$USER_2\"}"
fi

if run getMyMatch; then
  # Before the draw. The after-draw checks are in the runDraw section.
  new_group "Smoke Match"
  join 2 "$CODE"
  check "getMyMatch before draw -> 404" 404 2 GET "/groups/$GROUP/my-match"
  check "getMyMatch non-member -> 404" 404 3 GET "/groups/$GROUP/my-match"
  check "getMyMatch not a group id -> 404" 404 1 GET "/groups/not-a-group/my-match"
fi

if run runDraw; then
  # A full happy path: 3 members, one wishlist, draw, everyone sees one match.
  new_group "Smoke Draw"
  join 2 "$CODE"
  join 3 "$CODE"
  must 200 2 PUT "/groups/$GROUP/wishlist" '{"items":["Smoke 2 wants socks"],"note":"blue"}'
  login 1; login 2; login 3
  check "getMyMatch organiser before draw -> 404" 404 1 GET "/groups/$GROUP/my-match"
  check "runDraw not organiser -> 403" 403 2 POST "/groups/$GROUP/draw"
  check "status still open after 403" 200 1 GET "/groups/$GROUP" '"status":"open"'
  check "runDraw" 200 1 POST "/groups/$GROUP/draw" '"status":"drawn"'
  check "getGroup shows drawn" 200 2 GET "/groups/$GROUP" '"status":"drawn"'
  check "saveWishlist after draw -> 409" 409 2 PUT "/groups/$GROUP/wishlist" '{"items":["changed my mind"],"note":""}' '"error":"Wishlists are locked'
  check "  -> wishlist unchanged" 200 2 GET "/groups/$GROUP" '"myWishlist":{"items":["Smoke 2 wants socks"],"note":"blue"}'
  check "listMyGroups shows drawn" 200 3 GET /groups "{\"groupId\":\"$GROUP\",\"name\":\"Smoke Draw\",\"isOrganiser\":false,\"budget\":500,\"exchangeDate\":\"2026-12-25\",\"memberCount\":3,\"drawn\":true}"
  check "addExclusion after draw -> 409" 409 1 POST "/groups/$GROUP/exclusions" "{\"a\":\"$USER_1\",\"b\":\"$USER_2\"}"

  # Each member gets exactly one giftee, never themselves, all different.
  giftees=""
  first_draw=""
  for n in 1 2 3; do
    own="Smoke $n"; [ "$n" = 1 ] && own="Smoke One"
    check "getMyMatch user $n after draw" 200 "$n" GET "/groups/$GROUP/my-match" '"budget":500'
    name="$(field giftee.displayName)"
    if [ "$name" = "$own" ] || [ -z "$name" ]; then
      echo "FAIL user $n got giftee '$name'"
      FAILURES=$((FAILURES + 1))
    fi
    if [ "$name" = "Smoke 2" ] && ! grep -qF 'Smoke 2 wants socks' "$BODY_FILE"; then
      echo "FAIL the santa of Smoke 2 does not see their wishlist"
      FAILURES=$((FAILURES + 1))
    fi
    giftees="$giftees$name"$'\n'
    first_draw="$first_draw$n=$name;"
  done
  if [ "$(printf '%s' "$giftees" | sort -u | grep -c .)" = 3 ]; then
    echo "PASS three different giftees"
  else
    echo "FAIL giftees are not all different"
    FAILURES=$((FAILURES + 1))
  fi

  # Drawing twice must not redraw: 409, 403 for others, and every match unchanged.
  check "runDraw twice -> 409" 409 1 POST "/groups/$GROUP/draw"
  check "runDraw third time -> 409" 409 1 POST "/groups/$GROUP/draw"
  check "runDraw by member after draw -> 403" 403 3 POST "/groups/$GROUP/draw"
  second_draw=""
  for n in 1 2 3; do
    must 200 "$n" GET "/groups/$GROUP/my-match"
    second_draw="$second_draw$n=$(field giftee.displayName);"
  done
  if [ "$first_draw" = "$second_draw" ]; then
    echo "PASS matches unchanged after drawing twice"
  else
    echo "FAIL matches changed after a second draw attempt"
    FAILURES=$((FAILURES + 1))
  fi

  # Not enough members: 422. User 3 is not in this group: 403.
  new_group "Smoke Draw Two"
  join 2 "$CODE"
  check "runDraw by non-member -> 403" 403 3 POST "/groups/$GROUP/draw"
  check "runDraw with 2 members -> 422" 422 1 POST "/groups/$GROUP/draw"
  check "getMyMatch after 422 (too few) -> 404" 404 1 GET "/groups/$GROUP/my-match"

  # Impossible: with 3 people in one circle, any off-limits pair blocks every draw.
  new_group "Smoke Draw Impossible"
  join 2 "$CODE"
  join 3 "$CODE"
  must 200 1 POST "/groups/$GROUP/exclusions" "{\"a\":\"$USER_1\",\"b\":\"$USER_2\"}"
  check "runDraw impossible -> 422" 422 1 POST "/groups/$GROUP/draw"
  check "status still open after 422" 200 1 GET "/groups/$GROUP" '"status":"open"'
  check "getMyMatch after 422 (impossible) -> 404" 404 2 GET "/groups/$GROUP/my-match"
  check "runDraw unknown group -> 404" 404 1 POST "/groups/$NO_SUCH_GROUP/draw"
fi

if run emptyWishlist; then
  new_group "Smoke Empty Wishlist"
  join 2 "$CODE"
  join 3 "$CODE"
  W="/groups/$GROUP/wishlist"
  EMPTY='"myWishlist":{"items":[],"note":""}'
  NEED='"error":"Add at least one gift idea"'

  check "fresh member has empty myWishlist" 200 2 GET "/groups/$GROUP" "$EMPTY"
  check "fresh member hasWishlist false" 200 1 GET "/groups/$GROUP" '"displayName":"Smoke 2","hasWishlist":false'
  check "save empty items -> 400" 400 2 PUT "$W" '{"items":[],"note":""}' "$NEED"
  check "save without note, no items -> 400" 400 2 PUT "$W" '{"items":[]}' "$NEED"
  check "save whitespace-only items -> 400" 400 2 PUT "$W" '{"items":["","   ","\t"],"note":"   "}' "$NEED"
  check "save note only -> 400" 400 2 PUT "$W" '{"items":[],"note":"Surprise me"}' "$NEED"
  check "  -> still empty after rejected saves" 200 2 GET "/groups/$GROUP" "$EMPTY"
  check "  -> hasWishlist still false" 200 1 GET "/groups/$GROUP" '"displayName":"Smoke 2","hasWishlist":false'
  check "save one item, trimmed, blanks dropped" 200 2 PUT "$W" '{"items":["  Socks  ",""],"note":null}' '"ok":true'
  check "  -> stored trimmed, null note empty" 200 2 GET "/groups/$GROUP" '"myWishlist":{"items":["Socks"],"note":""}'
  check "  -> hasWishlist true" 200 1 GET "/groups/$GROUP" '"displayName":"Smoke 2","hasWishlist":true'
  check "clear back to blanks -> 400" 400 2 PUT "$W" '{"items":[" "],"note":""}' "$NEED"
  check "  -> previous wishlist kept" 200 2 GET "/groups/$GROUP" '"myWishlist":{"items":["Socks"],"note":""}'
  check "21 items -> 400" 400 2 PUT "$W" "$(node -e 'process.stdout.write(JSON.stringify({items: Array.from({length: 21}, (_, i) => "item " + i), note: ""}))')" '"error":"At most 20 items"'
  check "201-character item -> 400" 400 2 PUT "$W" "$(node -e 'process.stdout.write(JSON.stringify({items: ["x".repeat(201)], note: ""}))')" '"error":"Each item must be at most 200 characters"'
  check "empty body -> 400" 400 2 PUT "$W" ''
  check "empty object -> 400" 400 2 PUT "$W" '{}'
  check "items null -> 400" 400 2 PUT "$W" '{"items":null,"note":""}'
  check "items with a number -> 400" 400 2 PUT "$W" '{"items":[1],"note":""}'
  check "note a number -> 400" 400 2 PUT "$W" '{"items":["Socks"],"note":5}'

  # Only Smoke 2 has a wishlist: the draw works, and the other giftees show an empty one.
  must 200 1 POST "/groups/$GROUP/draw"
  for n in 1 2 3; do
    check "my-match user $n after draw" 200 "$n" GET "/groups/$GROUP/my-match" '"budget":500'
    if [ "$(field giftee.displayName)" != "Smoke 2" ] && ! grep -qF '"wishlist":{"items":[],"note":""}' "$BODY_FILE"; then
      echo "FAIL user $n: giftee without a wishlist should show an empty one"
      FAILURES=$((FAILURES + 1))
    fi
  done
fi

if run deleteGroup; then
  # A drawn group with a wishlist: every item, the invite and the index rows must go.
  new_group "Smoke Delete Drawn"
  join 2 "$CODE"
  join 3 "$CODE"
  must 200 2 PUT "/groups/$GROUP/wishlist" '{"items":["socks"],"note":""}'
  must 200 1 POST "/groups/$GROUP/draw"
  check "deleteGroup by member -> 403" 403 2 DELETE "/groups/$GROUP"
  check "group still there after 403" 200 2 GET "/groups/$GROUP" '"status":"drawn"'
  check "deleteGroup unknown group -> 404" 404 1 DELETE "/groups/$NO_SUCH_GROUP"
  check "deleteGroup not a group id -> 404" 404 1 DELETE "/groups/not-a-group"
  check "deleteGroup organiser -> 204" 204 1 DELETE "/groups/$GROUP"
  check "getGroup after delete -> 404" 404 1 GET "/groups/$GROUP"
  check "getGroup member after delete -> 404" 404 2 GET "/groups/$GROUP"
  check "my-match after delete -> 404" 404 3 GET "/groups/$GROUP/my-match"
  check "join with old code after delete -> 404" 404 3 POST /join "{\"inviteCode\":\"$CODE\",\"displayName\":\"Smoke 3\"}"
  check "deleteGroup twice -> 404" 404 1 DELETE "/groups/$GROUP"
  left="$(aws_ dynamodb query --table-name SecretSanta --key-condition-expression 'PK = :pk' \
    --expression-attribute-values "{\":pk\":{\"S\":\"GROUP#$GROUP\"}}" --select COUNT --query Count --output text)"
  invite="$(aws_ dynamodb get-item --table-name SecretSanta --key "{\"PK\":{\"S\":\"INVITE#$CODE\"},\"SK\":{\"S\":\"INVITE\"}}" --output text)"
  if [ "$left" = 0 ] && [ -z "$invite" ]; then
    echo "PASS no items left in the table for the deleted group (or its invite)"
  else
    echo "FAIL $left group items left, invite: '$invite'"
    FAILURES=$((FAILURES + 1))
  fi
  # The "my groups" index updates a moment later, so allow a few seconds.
  gone=""
  for _ in 1 2 3 4 5; do
    call 2 GET /groups
    if [ "$STATUS" = 200 ] && ! grep -qF "$GROUP" "$BODY_FILE"; then gone=1; break; fi
    sleep 1
  done
  if [ -n "$gone" ]; then echo "PASS deleted group gone from member's list"; else echo "FAIL deleted group still in member's list"; FAILURES=$((FAILURES + 1)); fi

  # An open group with an off-limits pair: EXCL items go too.
  new_group "Smoke Delete Open"
  join 2 "$CODE"
  login 1; login 2
  must 200 1 POST "/groups/$GROUP/exclusions" "{\"a\":\"$USER_1\",\"b\":\"$USER_2\"}"
  check "deleteGroup open group with a pair -> 204" 204 1 DELETE "/groups/$GROUP"
  left="$(aws_ dynamodb query --table-name SecretSanta --key-condition-expression 'PK = :pk' \
    --expression-attribute-values "{\":pk\":{\"S\":\"GROUP#$GROUP\"}}" --select COUNT --query Count --output text)"
  if [ "$left" = 0 ]; then echo "PASS no items left (pairs included)"; else echo "FAIL $left items left"; FAILURES=$((FAILURES + 1)); fi
fi

if run voice; then
  new_group "Smoke Voice"
  join 2 "$CODE"
  join 3 "$CODE"
  must 200 2 PUT "/groups/$GROUP/wishlist" '{"items":["woollen socks","a mystery novel"],"note":"blue please"}'
  check "voice before draw -> 404" 404 1 GET "/groups/$GROUP/my-match/voice"
  new_group_id="$GROUP"
  new_group "Smoke Voice Other"
  check "voice non-member -> 403" 403 3 GET "/groups/$GROUP/my-match/voice"
  GROUP="$new_group_id"
  check "voice unknown group -> 404" 404 1 GET "/groups/$NO_SUCH_GROUP/my-match/voice"
  must 200 1 POST "/groups/$GROUP/draw"
  for n in 1 2 3; do
    check "voice user $n after draw" 200 "$n" GET "/groups/$GROUP/my-match/voice" '"contentType":"audio/mpeg"'
    # Valid MP3: starts with an ID3 tag or an MPEG frame header, and is not tiny.
    if node -e '
      const b = Buffer.from(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).audioBase64, "base64");
      const mp3 = b.subarray(0, 3).toString() === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);
      process.exit(mp3 && b.length > 5000 ? 0 : 1);
    ' "$BODY_FILE"; then
      echo "PASS voice user $n is a real MP3"
    else
      echo "FAIL voice user $n is not a valid MP3"
      FAILURES=$((FAILURES + 1))
    fi
  done
fi

if run giftIdeas; then
  if [ "${SMOKE_GIFT_IDEAS:-0}" != 1 ]; then
    echo "SKIP giftIdeas (deployed only with EnableGiftIdeas=true; then run with SMOKE_GIFT_IDEAS=1)"
  else
    new_group "Smoke Gifts"
    join 2 "$CODE"
    join 3 "$CODE"
    must 200 2 PUT "/groups/$GROUP/wishlist" '{"items":["woollen socks","a mystery novel"],"note":"loves tea"}'
    check "gift ideas before draw -> 404" 404 1 GET "/groups/$GROUP/gift-ideas"
    drawn_group="$GROUP"
    new_group "Smoke Gifts Other"
    check "gift ideas non-member -> 403" 403 3 GET "/groups/$GROUP/gift-ideas"
    GROUP="$drawn_group"
    must 200 1 POST "/groups/$GROUP/draw"
    for n in 1 2 3; do
      check "gift ideas user $n" 200 "$n" GET "/groups/$GROUP/gift-ideas" '"ideas":['
      if node -e '
        const { ideas } = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
        const ok = ideas.length >= 1 && ideas.length <= 4 && ideas.every((i) =>
          typeof i.idea === "string" && i.idea && typeof i.why === "string" && Number.isInteger(i.approxPrice) && i.approxPrice > 0 && i.approxPrice <= 500);
        process.exit(ok ? 0 : 1);
      ' "$BODY_FILE"; then
        echo "PASS gift ideas user $n: well-formed and within budget"
      else
        echo "FAIL gift ideas user $n: bad shape or over budget"
        FAILURES=$((FAILURES + 1))
      fi
    done
  fi
fi

echo
if [ "$FAILURES" -gt 0 ]; then
  echo "$FAILURES check(s) failed (smoke groups kept for debugging; cleanup skipped)"
  exit 1
fi
echo "All checks passed"

# Remove the groups this script made: only groups named "Smoke ..." whose
# members are all smoke users. Set SMOKE_CLEANUP=0 to keep them.
if [ "${SMOKE_CLEANUP:-1}" != 0 ]; then
  echo
  echo "Cleaning up smoke groups..."
  AWS_PROFILE="$PROFILE" AWS_REGION="$REGION" STACK_NAME="$STACK" \
    node "$(dirname "$0")/cleanup-smoke.mjs" --delete --smoke-named | grep -E "^(Groups|Deleted|  skipped)"
fi
