#!/usr/bin/env bash
# Smoke tests against the deployed API.
#
# Usage (from Git Bash, in the repo root):
#   export SMOKE_EMAIL="test user email"
#   export SMOKE_PASSWORD="..."      # set it yourself; this script never prints it
#   bash backend/scripts/smoke.sh                # run every check
#   bash backend/scripts/smoke.sh createGroup    # run one check
#
# Needs: aws CLI (profile ishan-dev), curl, node.
# The test user must already exist in the user pool with a permanent password.

set -euo pipefail

PROFILE="${AWS_PROFILE:-ishan-dev}"
REGION="${AWS_REGION:-ap-southeast-2}"
STACK="${STACK_NAME:-secret-santa}"
ONLY="${1:-all}"

: "${SMOKE_EMAIL:?Set SMOKE_EMAIL to the test user email}"
: "${SMOKE_PASSWORD:?Set SMOKE_PASSWORD to the test user password}"

aws_() { aws --profile "$PROFILE" --region "$REGION" "$@" | tr -d '\r'; }

output() {
  aws_ cloudformation describe-stacks --stack-name "$STACK" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text
}

API_URL="$(output ApiUrl)"
POOL_ID="$(output UserPoolId)"
CLIENT_ID="$(output UserPoolClientId)"
echo "API: $API_URL"

# Build the auth parameters as JSON with node, so the password is never echoed
# and special characters in it are escaped correctly.
AUTH_PARAMS="$(node -e 'process.stdout.write(JSON.stringify({USERNAME: process.env.SMOKE_EMAIL, PASSWORD: process.env.SMOKE_PASSWORD}))')"

TOKEN="$(aws_ cognito-idp admin-initiate-auth \
  --user-pool-id "$POOL_ID" --client-id "$CLIENT_ID" \
  --auth-flow ADMIN_USER_PASSWORD_AUTH \
  --auth-parameters "$AUTH_PARAMS" \
  --query 'AuthenticationResult.IdToken' --output text)"
unset AUTH_PARAMS

if [ -z "$TOKEN" ] || [ "$TOKEN" = "None" ]; then
  echo "Could not get an ID token. Is the user's password permanent? (admin-set-user-password --permanent)" >&2
  exit 1
fi
echo "Signed in as test user (token not shown)"

BODY_FILE="$(mktemp)"
trap 'rm -f "$BODY_FILE"' EXIT
FAILURES=0

# check <label> <expected status> <method> <path> [json body] [noauth]
check() {
  local label="$1" expected="$2" method="$3" path="$4" body="${5:-}" noauth="${6:-}"
  local args=(-s -o "$BODY_FILE" -w '%{http_code}' -X "$method" "$API_URL$path")
  [ -z "$noauth" ] && args+=(-H "Authorization: $TOKEN")
  [ -n "$body" ] && args+=(-H 'Content-Type: application/json' --data "$body")
  local status
  status="$(curl "${args[@]}")"
  if [ "$status" = "$expected" ]; then
    echo "PASS $label: $status $(cat "$BODY_FILE")"
  else
    echo "FAIL $label: got $status, expected $expected: $(cat "$BODY_FILE")"
    FAILURES=$((FAILURES + 1))
  fi
}

run() { [ "$ONLY" = "all" ] || [ "$ONLY" = "$1" ]; }

if run noauth; then
  check "no token is rejected" 401 POST /groups '{}' noauth
fi

if run createGroup; then
  check "createGroup" 201 POST /groups '{"name":"Smoke Test Group","budget":500,"exchangeDate":"2026-12-25","displayName":"Smoke Tester"}'
  check "createGroup bad budget" 400 POST /groups '{"name":"Smoke Test Group","budget":-1,"exchangeDate":"2026-12-25","displayName":"Smoke Tester"}'
fi

echo
if [ "$FAILURES" -gt 0 ]; then
  echo "$FAILURES check(s) failed"
  exit 1
fi
echo "All checks passed"
