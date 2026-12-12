#!/usr/bin/env bash
# Puts every lot that has no plan onto its owner's NKE plan (15% discount, lookback),
# creating the plan if needed. Only reads unless run with --apply. Safe to rerun.
set -euo pipefail

apply=false
[[ "${1:-}" == "--apply" ]] && apply=true

export AWS_REGION="${AWS_REGION:-us-east-1}"

lots="$(aws dynamodb scan --table-name fife-espp-lots --output json)"
plans="$(aws dynamodb scan --table-name fife-espp-plans --output json)"

users="$(jq -r '[.Items[] | select(has("planId") | not) | .userId.S] | unique[]' <<<"$lots")"

if [[ -z "$users" ]]; then
  echo "Every lot already has a plan."
  exit 0
fi

for user in $users; do
  lot_ids="$(jq -r --arg user "$user" \
    '.Items[] | select(.userId.S == $user and (has("planId") | not)) | .id.S' <<<"$lots")"
  plan_id="$(jq -r --arg user "$user" \
    '[.Items[] | select(.userId.S == $user and .symbol.S == "NKE"
      and .discountRate.N == "0.15" and .lookback.BOOL)][0].id.S // empty' <<<"$plans")"

  echo "User $user: $(wc -l <<<"$lot_ids" | tr -d ' ') lot(s) without a plan"

  if [[ -n "$plan_id" ]]; then
    echo "  use existing NKE plan $plan_id"
  else
    plan_id="$(uuidgen | tr '[:upper:]' '[:lower:]')"
    now="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
    echo "  create NKE plan $plan_id"
    if "$apply"; then
      aws dynamodb put-item --table-name fife-espp-plans --item "$(
        jq -n --arg id "$plan_id" --arg user "$user" --arg now "$now" '{
          id: {S: $id}, userId: {S: $user}, name: {S: "NKE"}, symbol: {S: "NKE"},
          discountRate: {N: "0.15"}, lookback: {BOOL: true},
          createdAt: {S: $now}, updatedAt: {S: $now}
        }'
      )"
    fi
  fi

  for lot_id in $lot_ids; do
    echo "  set planId on lot $lot_id"
    if "$apply"; then
      aws dynamodb update-item --table-name fife-espp-lots \
        --key "{\"id\": {\"S\": \"$lot_id\"}}" \
        --update-expression 'SET planId = :plan' \
        --condition-expression 'attribute_exists(id) AND attribute_not_exists(planId)' \
        --expression-attribute-values "{\":plan\": {\"S\": \"$plan_id\"}}"
    fi
  done
done

"$apply" || echo "Dry run, nothing written. Rerun with --apply to make these changes."
