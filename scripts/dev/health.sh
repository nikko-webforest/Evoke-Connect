#!/bin/sh
# Checks the development stack answers on the endpoints the preview and the app rely on.
# Runs from the host: port 3000 is published by docker-compose.base44.yml.
set -u

BASE=${RC_DEV_BASE_URL:-http://localhost:3000}
failed=0

check() {
  label=$1
  url=$2
  want=$3
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$url" 2>/dev/null || echo 000)
  if [ "$code" = "$want" ]; then
    printf '  ok    %s (%s)\n' "$label" "$code"
  else
    printf '  FAIL  %s (got %s, want %s)\n' "$label" "$code" "$want"
    failed=1
  fi
}

check "page served by Vite" "$BASE/" 200
check "Meteor server health" "$BASE/livez" 200
check "REST API" "$BASE/api/info" 200

if [ "$failed" -ne 0 ]; then
  echo "One or more checks failed. See: docker compose -f docker-compose.base44.yml logs app" >&2
  exit 1
fi

echo "All health checks passed."
