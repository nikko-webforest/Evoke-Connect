#!/bin/sh
# Entry point for the Docker development environment. Full description: docs/dev-environment.md
set -eu

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
COMPOSE_FILE="$ROOT/docker-compose.base44.yml"
compose() { docker compose -f "$COMPOSE_FILE" "$@"; }

# Credentials for the functional checks are never committed: they come from the environment
# or from the git-ignored .env.dev.local file (see .env.dev.example).
if [ -f "$ROOT/.env.dev.local" ]; then
  set -a
  . "$ROOT/.env.dev.local"
  set +a
fi

usage() {
  cat <<'EOF'
Usage: scripts/dev/dev.sh <command>

  up        build the toolchain image and start MongoDB, the replica set and the app
  down      stop the stack, keeping the database volume
  restart   restart the app service (MongoDB keeps running)
  status    show container state and health
  health    check the app answers on its HTTP endpoints
  logs      follow the app log
  verify    functional checks: auth, channels, DMs, uploads, real time
  reset     stop the stack and delete the database volume (destructive)
EOF
}

case "${1:-}" in
  up) compose up -d --build ;;
  down) compose down ;;
  restart) compose restart app ;;
  status) compose ps ;;
  health) "$ROOT/scripts/dev/health.sh" ;;
  logs) compose logs -f app ;;
  verify)
    compose exec -T \
      -e RC_DEV_ADMIN_USER="${RC_DEV_ADMIN_USER:-}" \
      -e RC_DEV_ADMIN_PASSWORD="${RC_DEV_ADMIN_PASSWORD:-}" \
      app node /app/scripts/dev/verify.mjs
    ;;
  reset)
    printf 'This deletes the development database. Continue? [y/N] '
    read -r answer
    case "$answer" in
      y | Y) compose down -v ;;
      *) echo "aborted"; exit 1 ;;
    esac
    ;;
  *)
    usage
    exit 2
    ;;
esac
