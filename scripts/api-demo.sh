#!/usr/bin/env bash
set -euo pipefail

base_url=${BASE_URL:-http://localhost:3000}
customer_id=${CUSTOMER_ID:-1}
recipient_id=${RECIPIENT_ID:-2}

for id in "$customer_id" "$recipient_id"; do
  if [[ ! "$id" =~ ^[1-9][0-9]*$ ]]; then
    printf 'CUSTOMER_ID and RECIPIENT_ID must be positive integers.\n' >&2
    exit 1
  fi
done

response=$(mktemp)
trap 'rm -f "$response"' EXIT

request() {
  local expected=$1 method=$2 path=$3 status
  shift 3
  status=$(curl --silent --show-error --max-time 10 --output "$response" \
    --write-out '%{http_code}' --request "$method" "$base_url$path" "$@")
  printf '\n%s %s → HTTP %s\n' "$method" "$path" "$status"
  cat "$response"
  printf '\n'
  if [[ "$status" != "$expected" ]]; then
    printf 'Expected HTTP %s, got %s.\n' "$expected" "$status" >&2
    exit 1
  fi
}

create_transfer() {
  local expected=$1 amount=$2
  request "$expected" POST /transfers \
    --header 'Content-Type: application/json' \
    --data "{\"customerId\":$customer_id,\"recipientId\":$recipient_id,\"amount\":$amount}"
}

request 200 GET /health
create_transfer 400 9.99
create_transfer 201 50
transfer_id=$(node -e '
  const assert = require("node:assert/strict");
  const fs = require("node:fs");
  const transfer = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
  assert.equal(transfer.amount, "50.00");
  assert.equal(transfer.fee, "2.00");
  assert.equal(transfer.total, "52.00");
  assert.equal(transfer.status, "PENDING");
  assert.ok(Number.isInteger(transfer.id) && transfer.id > 0);
  console.log(transfer.id);
' "$response")

request 200 GET "/transfers/$transfer_id"
request 200 GET "/customers/$customer_id/transfers"
request 200 GET "/customers/$customer_id/transfers?status=PENDING"
request 200 PATCH "/transfers/$transfer_id/cancel"
request 409 PATCH "/transfers/$transfer_id/cancel"
request 404 GET /transfers/2147483647
