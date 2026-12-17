# Docker development environment

**Who this is for:** anyone running Rocket.Chat from source in the Base44 sandbox or in
any Docker host, without installing Node, Yarn, Meteor, Rust or MongoDB on the machine.

**After reading this you will have:** the app running on port 3000 from the working tree
with hot reload, a persistent development database, and repeatable start, restart, health
and verification commands.

This is the containerised counterpart of [getting-started.md](getting-started.md), which
covers installing the same toolchain directly on a workstation. Use one or the other, not
both.

| What | Where |
| --- | --- |
| Toolchain image | `docker/dev/Dockerfile` |
| Stack definition | `docker-compose.base44.yml` |
| Commands | `scripts/dev/dev.sh` |
| Health check | `scripts/dev/health.sh` |
| Functional checks | `scripts/dev/verify.mjs` |
| Sandbox preparation (swap) | `scripts/dev/sandbox-prep.sh` |

---

## 1. Toolchain

Every version is pinned in the repository, and the image reads the same pins, so the
environment cannot drift from the code:

| Tool | Version | Pinned in | Provided by |
| --- | --- | --- | --- |
| Node.js | 26 (`engines` allows `>=26.15.0 <27`) | `package.json` → `volta.node`, `engines.node` | `node:26` base image |
| Yarn | 4.18.1 | `package.json` → `packageManager` | `.yarn/releases`, launched by `docker/dev/yarn-shim` |
| Meteor | 3.6.3 | `apps/meteor/.meteor/release` | Meteor installer in the image |
| Rust | 1.88.0 | `packages/message-parser-napi/rust-toolchain.toml` | rustup in the image |
| MongoDB | 8.0 | `docker-compose.base44.yml` | `mongodb/mongodb-community-server:8.0-ubi8` |
| Build tools | — | — | `python3`, `make`, `g++` in the image (node-gyp and native modules) |

Node 26 no longer ships Corepack, so `yarn` is a small shim that finds
`.yarn/releases/yarn-4.18.1.cjs` above the working directory and runs it. There is nothing
to enable by hand.

The image is built by Compose on first use and rebuilt when the Dockerfile changes:

```bash
docker compose -f docker-compose.base44.yml build
```

Update a version in the repository pin first, then in `docker/dev/Dockerfile` (the `ARG`
defaults) so the two stay in step.

---

## 2. Quick start

```bash
scripts/dev/sandbox-prep.sh   # Base44 sandbox only: adds swap (see section 8)
scripts/dev/dev.sh up         # build the image, start MongoDB, the replica set and the app
scripts/dev/dev.sh health     # wait until the app answers
```

Open the preview (host port 3000). On a database that has never been set up, the Setup
Wizard asks for the admin account and the organization — that is the first and only manual
step. It is a normal part of the app, not of the environment.

The first start compiles the Meteor app and takes 10–15 minutes. Later starts reuse the
compilation cache in `apps/meteor/.meteor/local` and take 2–5 minutes.

---

## 3. Services and data

| Service | Image | Purpose | Data |
| --- | --- | --- | --- |
| `mongo` | MongoDB 8.0 | Database, started with `--replSet rs0` | named volume `mongo-data` → `/data/db` |
| `mongo-init` | MongoDB 8.0 | one-shot: `rs.initiate()` once the database answers, then exits | — |
| `app` | `rocketchat-dev:local` (built from `docker/dev/Dockerfile`) | `yarn dev`: Vite on 3000, Meteor on 3100 | the working tree, bind-mounted at `/app` |

**Why a replica set.** Rocket.Chat uses transactions and change streams, which MongoDB only
serves on a replica set. A single-node set (`rs0`) is enough; `mongo-init` is idempotent, so
restarting the stack never re-initiates it. The connection string carries
`?replicaSet=rs0`.

**What survives what.**

| Action | Database | `node_modules` | Meteor build cache |
| --- | --- | --- | --- |
| `dev.sh restart` | kept | kept | kept |
| `dev.sh down` + `up` | kept (volume) | kept (bind mount) | kept |
| sandbox recreated | **lost** | kept if the clone is re-imported | same |

`dev.sh reset` deletes the database volume and is the only way to get a clean database
without touching files.

Dependencies are installed by `docker/dev/start-app.sh` on start, and only when
`node_modules/.yarn-state.yml` is missing or older than `yarn.lock`. `yarn dev` then builds
the workspace packages the app reads from `dist` before it starts the servers.

---

## 4. Start, restart and health

| Task | Command |
| --- | --- |
| Start or update the stack | `scripts/dev/dev.sh up` |
| Restart the app only (MongoDB keeps running) | `scripts/dev/dev.sh restart` |
| Stop, keeping the database | `scripts/dev/dev.sh down` |
| Container state and health | `scripts/dev/dev.sh status` |
| Endpoint check | `scripts/dev/dev.sh health` |
| Follow the app log | `scripts/dev/dev.sh logs` |
| Functional checks | `scripts/dev/dev.sh verify` |
| Clean database (destructive) | `scripts/dev/dev.sh reset` |

`health.sh` checks three endpoints from the host: the page served by Vite (`/`), the Meteor
server (`/livez`) and the REST API (`/api/info`). Compose also health-checks the app
container itself, probing **both** Vite and Meteor, with a 15-minute start period so the
first compilation is not mistaken for a failure; `mongo` answers `ping` after a 20-second
grace period, and `mongo-init` must exit successfully before the app starts.

Server-side edits make Meteor restart on its own; client edits hot-reload. `dev.sh restart`
is only needed after a dependency, Compose or environment change.

---

## 5. Configuration

Set in `docker-compose.base44.yml`:

| Variable | Value | Why |
| --- | --- | --- |
| `PORT` | `3000` | Vite, the page the preview opens |
| `METEOR_PORT` | `3100` | the server Vite proxies to |
| `ROOT_URL` | `https://3000-$BASE44_PUBLIC_HOST_SUFFIX` | links the server builds (emails, OAuth callbacks, `Site_Url`) point at the preview origin. Outside Base44, set `RC_ROOT_URL` |
| `MONGO_URL` | `mongodb://mongo:27017/rocketchat?replicaSet=rs0` | the `mongo` service |
| `RC_DEV_ALLOWED_HOSTS` | `.$BASE44_SANDBOX_HOST_DOMAIN,localhost,127.0.0.1` | Vite rejects unknown `Host` headers; the sandbox hostname changes with the sandbox, so the wildcard is required |
| `NODE_OPTIONS` | `--max-old-space-size=3072` | keeps the build inside the sandbox's memory |
| `METEOR_ALLOW_SUPERUSER` | `true` | the container runs as root |
| `DO_NOT_TRACK` | `1` | no telemetry from the sandbox |

**Preview proxy.** The preview serves whatever listens on host port 3000, which is Vite.
Vite forwards the server routes (`/api`, `/websocket`, `/sockjs`, `/_oauth`, `/avatar`,
`/file-upload`, …) to Meteor on 3100 — including the WebSocket upgrade for
`/websocket` and `/sockjs`, which is the path real-time messaging takes. Nothing in the
application is changed for the proxy; the host allowlist is the existing
`RC_DEV_ALLOWED_HOSTS` setting.

**Credentials for the functional checks.** `scripts/dev/dev.sh verify` reads
`RC_DEV_ADMIN_USER` and `RC_DEV_ADMIN_PASSWORD`. They are never committed: put them in the
git-ignored `.env.dev.local` (copy `.env.dev.example`) or in the Base44 secrets store,
which delivers them to `/run/base44/app.env`.

---

## 6. Development and production settings

The Compose stack is development only, and everything that exists for development lives in
it, not in the application:

| Development only | Production |
| --- | --- |
| `docker-compose.base44.yml`, `docker/dev/*` | `docker-compose-local.yml` / `docker-compose-ci*.yml` and the published `ghcr.io` images |
| source bind-mounted at `/app`, `yarn dev` | client built by `yarn build:client` and served by the server |
| `RC_DEV_ALLOWED_HOSTS`, `METEOR_ALLOW_SUPERUSER`, `DO_NOT_TRACK` | not set; the server runs as a non-root user behind a TLS terminator |
| MongoDB in a Compose service, no authentication, not published | managed MongoDB with authentication and backups |
| `ROOT_URL` pointing at the preview origin | the public workspace URL |

No application file is modified for the sandbox, so production behaviour is unchanged by
this environment. The app reads its settings from environment variables in both cases.

---

## 7. Secrets

- Nothing in this repository contains a password or key. `.env.dev.local` is git-ignored;
  `.env.dev.example` holds empty names only.
- In Base44, secrets are stored in the app's secrets store and delivered to
  `/run/base44/app.env`; add it as an `env_file` entry to any service that needs them.
- The development MongoDB has no credentials because it publishes no port and is only
  reachable on the Compose network. Give it a user/password before it is exposed to
  anything else.

---

## 8. Resources and Base44 limits

| Resource | Needed | Notes |
| --- | --- | --- |
| RAM | 8 GB, plus 8 GB swap | the sandbox has ~7.8 GB; the Meteor build peaks above it, so `sandbox-prep.sh` adds swap |
| Disk | ~30 GB | image 5.6 GB, `node_modules` 1.8 GB, `.yarn` 0.6 GB, build cache 0.2 GB |
| CPU | 2+ cores | the first compilation is CPU-bound |
| Network | image pull + Meteor/rustup download on first build | afterwards only package installs |

Limits found in the Base44 sandbox, and how this environment works around them:

- **The sandbox host has no language runtimes.** Everything runs in containers: use
  `docker compose … exec` for tests and scripts.
- **Swap is not persistent.** A recreated sandbox needs `scripts/dev/sandbox-prep.sh`
  again; it is idempotent.
- **Node 26 has no Corepack.** `docker/dev/yarn-shim` resolves the pinned Yarn release.
- **Meteor refuses to run as root** without `METEOR_ALLOW_SUPERUSER=true`.
- **The sandbox hostname changes** whenever the sandbox is recreated, so allowlists must
  use the `$BASE44_SANDBOX_HOST_DOMAIN` wildcard, never a resolved host.
- **No managed environment repository in this sandbox.** `configure_environment` is not
  available in this session, so the stack is versioned here, in the repository, instead.
  Nothing is lost: the Compose file, the image definition and the scripts are the complete
  environment.
- **Container data is not durable.** Recreating the sandbox loses the `mongo-data` volume.
  The environment comes back with one command; the data does not, and is not backed up
  automatically.

---

## 9. Restoring a recreated sandbox

Exact steps, nothing else required:

```bash
# 1. the repository at the environment branch
git clone --branch <branch> https://github.com/<org>/<repo>.git
cd <repo>

# 2. sandbox preparation (Base44 only, needs root): swap for the build
scripts/dev/sandbox-prep.sh

# 3. build the toolchain image and start the stack
scripts/dev/dev.sh up

# 4. wait for the app (10-15 min on a cold cache)
scripts/dev/dev.sh health

# 5. create the admin account in the Setup Wizard shown in the preview

# 6. credentials for the checks, then run them
cp .env.dev.example .env.dev.local   # fill in the admin user and password
scripts/dev/dev.sh verify
```

The database comes up empty, because the volume was lost with the sandbox. To keep data
across recreations, restore a `mongodump` into the `mongo` service before starting the app.

---

## 10. What `verify` checks

`scripts/dev/verify.mjs` runs inside the app container and exercises the features that
must keep working, creating and deleting its own data:

1. the REST API answers without authentication;
2. an admin signs in;
3. `#general` is listed;
4. a message posted to `#general` appears in the room history;
5. a direct message to a freshly created user is delivered;
6. a file upload is stored and posted as a message with an attachment;
7. a message arrives over the real-time stream (DDP `/websocket` subscription).

Every check prints `ok` or `FAIL`, and the script exits non-zero if any failed. Its test
user, direct-message room, messages and upload are removed at the end.
