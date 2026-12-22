# Portfolio

<https://kleavox.xyz>, one Cloudflare Worker. `www` redirects to the root.

## Structure

| Path                        | What                                                               |
| --------------------------- | ------------------------------------------------------------------ |
| `app/`                      | the site: Vite, React, Tailwind 4, three.js for the board viewer   |
| `app/src/data/content.json` | all copy, the project list and `origin`                            |
| `app/src/styles/global.css` | colour tokens (light and dark), fonts, the few custom classes      |
| `app/public/`               | favicon, touch icon, `og/` cards, `work/` board pictures, `models/` |
| `worker/`                   | the Worker: `www` 301, `/health`, then the static files            |
| `scripts/`                  | route emitter, budget check, OG and picture builder, GLB pipeline  |

## Commands

Node 26, pnpm 12.29.0.

```bash
pnpm install
pnpm --filter @portfolio/app dev     # Vite only, no Worker
pnpm --filter @portfolio/app build && pnpm dev   # the Worker on app/dist, port 8787
pnpm typecheck
pnpm lint                             # oxlint
pnpm test                             # scripts + worker, then the app
pnpm build                            # test, build, emit routes, worker dry run, budget
```

`pnpm build` fails if the initial JS goes over 100 KB gzip.

## Deploy

A push to `main` deploys (`.github/workflows/deploy.yml`, also runnable by hand
from `main`): `pnpm build`, then `wrangler deploy --strict`. `ci.yml` runs on pull
requests and pushes to `main`: install, typecheck, build.

Repository secrets, nothing else:

- `CLOUDFLARE_API_TOKEN`: account Workers Scripts Edit; zone `kleavox.xyz`
  Zone Read, Workers Routes Edit, DNS Edit.
- `CLOUDFLARE_ACCOUNT_ID`

## Env (scripts only; the site and the build need none)

| Name                | Used by                                    | Default            |
| ------------------- | ------------------------------------------ | ------------------ |
| `DELTAT32_HARDWARE` | `models:deltat32`, `models:clusters`       | none, required     |
| `KICAD_CLI`         | `models:deltat32`                          | `kicad-cli` on PATH |

## Maintenance

- **Copy:** edit `content.json`. Every `/work/<slug>/` page, the sitemap and the
  OG tags come from it at build.
- **New project:** add it to `projects`, then to `groups` (and `selected` if it
  goes on the home page), then redraw the OG cards.
- **OG cards, touch icon, board pictures:** `python scripts/build-og.py
  deltat32=<light.png> deltat32@dark=<dark.png>`. How to take the board shots is
  in the script's docstring. Run it after changing copy, colours or the mark.
- **Board model:** `DELTAT32_HARDWARE=<path> pnpm models:deltat32`, then
  `pnpm models:clusters`, then `pnpm models:build`. The output in
  `app/public/models/` is committed; the build never needs KiCad.
- **Favicon:** `app/public/favicon.svg`, `Mark.tsx` (header, footer) and
  `mark_image()` in `build-og.py` draw the same mark. Change all three.
- **Theme script:** the inline script in `app/index.html` is allowed by its hash
  in `app/public/_headers`. Change one, change the other (`theme.test.ts`).
- **Domain:** change `origin` in `content.json` and both routes in
  `worker/wrangler.jsonc` together (`deploy-config.test.mjs`).
- **DNS:** keep the MX and TXT records of `kleavox.xyz`; they carry mail for
  `hello@kleavox.xyz`.
- **Old URLs:** `/hardware/*` is redirected in `app/public/_redirects`.
- **Bot Fight Mode** may challenge `curl`; check the site in a browser.
