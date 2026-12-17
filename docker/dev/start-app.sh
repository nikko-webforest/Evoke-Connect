#!/bin/sh
# Starts the Rocket.Chat development server from the mounted working tree.
# `yarn dev` builds the workspace packages the app reads from dist, then runs the Meteor
# server (METEOR_PORT) and Vite (PORT) together, with hot reload for both.
set -e

cd /app

# Dependencies live in the bind mount, so they survive a container restart. Install only when
# the lockfile is newer than the last install (or nothing is installed yet).
if [ ! -f node_modules/.yarn-state.yml ] || [ yarn.lock -nt node_modules/.yarn-state.yml ]; then
  echo "[dev] installing workspace dependencies"
  yarn install
fi

cd apps/meteor
exec yarn dev
