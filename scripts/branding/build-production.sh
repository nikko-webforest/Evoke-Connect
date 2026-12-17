#!/bin/sh
# Builds the Evoke Connect production image from this source tree.
# The build compiles every workspace package, bundles the Meteor server and the Vite client,
# and installs the bundle's runtime dependencies — it takes tens of minutes on a laptop.
set -eu

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
IMAGE=${IMAGE:-evoke-connect:latest}

docker build --file "$ROOT/docker/production/Dockerfile" --tag "$IMAGE" "$ROOT"

printf 'built %s\n' "$IMAGE"
