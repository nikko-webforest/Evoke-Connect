# Evoke Connect branding

Evoke Connect is this Rocket.Chat source tree, branded for Evoke Fragrance Bar. The messaging
engine, permissions, real-time delivery, uploads, search, threads and notifications are
unchanged; only presentation, naming and the default navigation order are customised.

## Where the brand lives

| What | File |
|------|------|
| Product name, metadata, asset paths, colour palette | `apps/meteor/lib/evoke/brand.ts` |
| Palette applied to Fuselage (light and dark) | `apps/meteor/client/evoke/palette.ts` |
| Design tokens (`--evoke-*`) and legacy variable overrides | `apps/meteor/client/styles/imports/evoke/tokens.css` |
| Component styling that tokens cannot express | `apps/meteor/client/styles/imports/evoke/components.css` |
| Wordmark component (loading screen, branded surfaces) | `apps/meteor/client/evoke/EvokeLogo.tsx` |
| Brand assets (logo, icons, favicon) | `apps/meteor/_public/images/logo/*`, generated from `scripts/branding/evoke-logo.png` |

The four brand colours are declared once in `brand.ts` (for code) and once in `tokens.css` (for
styles); every other value derives from them. Change both together.

## Changing the brand

1. Replace `scripts/branding/evoke-logo.png` with the official artwork (white wordmark on black).
2. Regenerate the asset set inside the app container, which has `sharp` installed:

   ```bash
   docker compose -f docker-compose.base44.yml exec -T app node scripts/branding/generate-assets.mjs
   ```

3. Update the colours and name in `brand.ts` and `tokens.css`.
4. Set the workspace name in **Administration → Workspace → Settings → General → Site Name**
   (new installs default to `Evoke Connect`).

## What the branding covers

- **Sign-in and registration**: branded background artwork, Evoke wordmark and title (the title
  reads `Site_Name`), rounded form surfaces and a brand-coloured primary action.
- **Workspace shell**: sidebar, side panels and top bar keep the brand's dark green in both
  themes; the active conversation is highlighted in the secondary green.
- **Conversation**: message hover surfaces, readable body line height, rounded composer with a
  brand focus ring.
- **Loading, empty and error states**: brand canvas, wordmark and accent-coloured progress dots;
  empty states use the palette's title and subtitle colours.
- **Themes**: light and dark are both defined; high contrast keeps Rocket.Chat's accessible
  palette untouched.
- **Metadata and installability**: `Site_Name`, page title, description, theme colour, web
  manifest (`Evoke Connect` / `Evoke`) and the full favicon, apple-touch and maskable icon set.

Attribution, copyright headers and licence files are untouched, and no commercial feature or
licence check was changed.

## Navigation and permissions

The sidebar keeps Rocket.Chat's permission model: administration entries only render for
authorised admins, and Directory requires the `view-directory` permission. The default sidebar
order for new users is set in `apps/meteor/server/settings/accounts.ts`
(`Accounts_Default_User_Preferences_sidebarSectionsOrder`) to conversations, saved messages,
channels, direct messages and teams; live chat and discussion sections stay available to admins
through the same setting.

## Production image

`docker/production/Dockerfile` builds an image from this source tree — not from Rocket.Chat's
published image. It compiles the workspace packages, runs the Vite client build, bundles the
Meteor server, and installs the bundle's runtime dependencies in the builder stage.

```bash
scripts/branding/build-production.sh                    # evoke-connect:latest
IMAGE=registry.example.com/evoke-connect:1.0 scripts/branding/build-production.sh
```

Run it against a MongoDB replica set (transactions and change streams require one):

```bash
docker run -d --name evoke-connect -p 3000:3000 \
  -e ROOT_URL=https://connect.example.com \
  -e MONGO_URL='mongodb://mongo:27017/rocketchat?replicaSet=rs0' \
  evoke-connect:latest
```

| Variable | Purpose |
|----------|---------|
| `ROOT_URL` | public URL of the deployment; must match the browser origin |
| `MONGO_URL` | MongoDB connection string, including `replicaSet` |
| `PORT` | HTTP port (default `3000`) |

## Known limitations

- The wordmark is raster artwork upscaled 3× for the largest rendered size; it stays crisp at
  the sizes the layouts use, but it is not vector art.
- `safari-pinned-tab.svg` renders the brand tile with the letter cut out; Safari shows pinned
  tabs as a silhouette, so the wordmark itself is not readable there.
- Brand colours are applied to the light and dark themes; the high-contrast theme intentionally
  keeps Rocket.Chat's palette.
