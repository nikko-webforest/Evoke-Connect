# Toolchain image for running Rocket.Chat from source (Docker development environment).
#
# Every version here mirrors a pin in the repository, so the image never drifts from it:
#   Node 26       package.json -> volta.node / engines.node (>=26.15.0 <27)
#   Yarn 4.18.1   package.json -> packageManager (see yarn-shim: Node 26 has no Corepack)
#   Meteor 3.6.3  apps/meteor/.meteor/release
#   Rust 1.88.0   packages/message-parser-napi/rust-toolchain.toml
#
# Usage and the full environment description: docs/dev-environment.md
FROM node:26

ENV DEBIAN_FRONTEND=noninteractive

ARG METEOR_RELEASE=3.6.3
ARG RUST_TOOLCHAIN=1.88.0

# Build dependencies for native modules (node-gyp) and for the Meteor/Rust builds.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      ca-certificates curl git procps python3 make g++ \
 && rm -rf /var/lib/apt/lists/*

# The Meteor tool at the release pinned by apps/meteor/.meteor/release.
RUN curl -fsSL "https://install.meteor.com/?release=METEOR@${METEOR_RELEASE}" | sh
ENV PATH="/root/.meteor:${PATH}"

# The Rust toolchain for packages/message-parser-napi (its rust-toolchain.toml pins the channel).
RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
      | sh -s -- -y --profile minimal --default-toolchain "${RUST_TOOLCHAIN}"
ENV PATH="/root/.cargo/bin:${PATH}"

# `yarn` resolves the release pinned in package.json -> packageManager.
COPY yarn-shim /usr/local/bin/yarn
RUN chmod +x /usr/local/bin/yarn

WORKDIR /app
