# syntax=docker/dockerfile:1

# Production image for Evoke Connect, built from this source tree.
#
# The published Rocket.Chat image is not used: it carries Rocket.Chat's own client and would
# drop every Evoke change. This file compiles the workspaces, bundles the Meteor server with
# the Vite client, and installs the bundle's runtime dependencies in the builder stage, where
# the native build tools still exist.
#
#   scripts/branding/build-production.sh          # builds evoke-connect:latest
#   IMAGE=registry.example.com/evoke-connect:1.0 scripts/branding/build-production.sh
#
# Full instructions, including the required environment variables: docs/evoke-connect.md

FROM node:26 AS builder

# Every version mirrors a pin in the repository (see docker/dev/Dockerfile).
ARG METEOR_RELEASE=3.6.3
ARG RUST_TOOLCHAIN=1.88.0

ENV DEBIAN_FRONTEND=noninteractive \
    METEOR_ALLOW_SUPERUSER=true \
    TOOL_NODE_FLAGS=--max-old-space-size=8192

RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      ca-certificates curl git procps python3 make g++ \
 && rm -rf /var/lib/apt/lists/*

RUN curl -fsSL "https://install.meteor.com/?release=METEOR@${METEOR_RELEASE}" | sh
ENV PATH="/root/.meteor:${PATH}"

RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
      | sh -s -- -y --profile minimal --default-toolchain "${RUST_TOOLCHAIN}"
ENV PATH="/root/.cargo/bin:${PATH}"

# `yarn` resolves the release pinned in package.json -> packageManager.
COPY docker/dev/yarn-shim /usr/local/bin/yarn
RUN chmod +x /usr/local/bin/yarn

WORKDIR /app
COPY . .

RUN yarn install --immutable

# The server reads every workspace package from its build output.
RUN yarn turbo build

# `build:ci` builds the Vite client, bundles the Meteor server, then copies `_public/` and the
# client chunks into the bundle's client directory.
RUN yarn workspace @rocket.chat/meteor build:ci

# The bundle ships its own package.json; its dependencies are installed here so the runtime
# image needs no compilers.
RUN cd /tmp/dist/bundle/programs/server && npm install --omit=dev

FROM node:26-slim AS runtime

ENV NODE_ENV=production \
    PORT=3000

WORKDIR /app

COPY --from=builder /tmp/dist/bundle /app/bundle

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=120s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/livez').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "bundle/main.js"]
