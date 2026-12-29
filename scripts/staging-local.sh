#!/usr/bin/env bash
# La pile est créée et détruite par le job GitHub, sans secret hébergé.
set -euo pipefail
test "$(git rev-parse HEAD)" = "$RELEASE_SHA"
test -z "${PRODUCTION_DATABASE_URL:-}${STAGING_DATABASE_URL:-}${SUPABASE_ACCESS_TOKEN:-}${VERCEL_TOKEN:-}"
status="$(sh scripts/supabase-local.sh status -o env)"
get_value() { printf '%s\n' "$status" | sed -n "s/^$1=\"\(.*\)\"$/\1/p"; }
export NEXT_PUBLIC_SUPABASE_URL="$(get_value API_URL)"
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$(get_value ANON_KEY)"
export SUPABASE_SECRET_KEY="$(get_value SERVICE_ROLE_KEY)"
database="$(get_value DB_URL)"
test -n "$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" && test -n "$SUPABASE_SECRET_KEY" || exit 1
STAGING_DATABASE_URL="$database" node scripts/ephemeral-staging.mjs local
STAGING_DATABASE_URL="$database" npm run release:drift:staging
unset status database
export APP_ENV=test NEXT_PUBLIC_APP_URL=http://127.0.0.1:3002
export LEAD_CAPTURE_SALT="$(openssl rand -hex 24)" LEAD_CAPTURE_ENABLED=false
export TR1_HUBSPOT_MODE=dry_run TR1_HUBSPOT_WRITE_ENABLED=false NEXT_TELEMETRY_DISABLED=1
npm run build
node_modules/.bin/next start -H 127.0.0.1 -p 3002 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for i in {1..40}; do
  kill -0 "$server"
  if curl -fsS "$NEXT_PUBLIC_APP_URL/api/release-health" >/dev/null 2>&1; then break; fi
  sleep 1
done
BASE_URL="$NEXT_PUBLIC_APP_URL" ALLOW_LOCAL_SMOKE=true EXPECTED_APP_ENV=test \
  EXPECTED_RELEASE_SHA="$RELEASE_SHA" npm run staging:smoke
