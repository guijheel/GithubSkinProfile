# GitHub Skin Studio

Design your GitHub profile, customize every detail and publish your new identity in one click.

GitHub Skin Studio is an open-source SaaS app that turns a visual skin editor into a real
GitHub profile README. Connect with GitHub OAuth, design a theme, preview it exactly as GitHub
renders it, then commit the generated `README.md` to your `username/username` repository through
the GitHub REST API — with a diff review, explicit confirmation and a restorable backup.

![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-PostgreSQL-2D3748?style=flat-square&logo=prisma&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-22C55E?style=flat-square)

## Features

- **GitHub OAuth with PKCE** — state verification, opaque database sessions, AES-256-GCM
  encrypted access tokens stored server-side only.
- **Visual skin editor** — identity, palette, header/banner, widgets, tech stack, custom sections
  and free-form Markdown, with an instant GitHub-like preview.
- **README builder** — snippets toolbar (headings, images, badges, tables, code), live preview and
  raw Markdown view.
- **AI profile generator** — optional OpenAI-compatible endpoint (Z.ai by default) drafts a
  structured README; rate-limited and always reviewed before publishing.
- **GitHub Profile Audit** — reads your public profile, repositories and profile README, scores ten
  weighted categories, ranks the projects worth showcasing, detects technologies (without claiming
  mastery), proposes a corrected bio from before/after values and generates a README in five styles.
  Nothing is written without confirmation, and the previous bio/README is snapshotted for restore.
  See [`PROFILE_AUDIT.md`](./PROFILE_AUDIT.md).
- **Project Health** — scans any repository for exposed secrets, OSV dependency advisories, code
  quality, performance signals, accessibility, SEO and repository hygiene. Scores exist only for
  executed checks; skipped checks and coverage are always displayed. Additive fixes are committed on
  a dedicated branch and proposed as a pull request. See [`PROJECT_HEALTH.md`](./PROJECT_HEALTH.md).
- **9 languages, offline** — English, French, Spanish, German, Italian, Portuguese, Japanese,
  Chinese and Arabic (RTL) through i18next, with typed keys, plural rules, `Intl` date/number/currency
  formatting, a header + settings selector, cookie/localStorage persistence and an `npm run
  i18n:check` coverage report. No AI or translation API. See [`I18N.md`](./I18N.md).
- **One-click publish** — creates the profile repository if needed, shows the exact diff and
  requires an explicit confirmation. Conflicts are detected via the README blob SHA.
- **Version history** — the previous README is captured before every deployment and can be
  restored at any time.
- **Profile builder** — the README is assembled from an ordered list of typed blocks (header,
  about, tech, skills, repositories, grid, widgets, socials, badges, banner, divider, text,
  markdown, visitors, footer). Drag to reorder, hide, duplicate, save snapshots, undo/redo, and
  export the result as `.md`. Skins without a layout keep rendering in the legacy order.
- **10 templates + marketplace** — publish a skin, like/install community skins, share public
  pages at `/s/<slug>`.
- **Theme Studio** — 101 built-in themes across 18 categories, including a 50-theme CSS 3D collection, a visual + JSON theme builder with
  undo/redo and autosave, side-by-side comparison, import (JSON, ZIP, URL, GitHub repo), export
  (JSON, ZIP, versioned design tokens, GitHub repository), favorites, version history and a public community gallery with
  likes, ratings and downloads. The format is documented in [`THEME_FORMAT.md`](./THEME_FORMAT.md)
  and published as JSON Schema at [`/theme.schema.json`](./public/theme.schema.json).
- **Fifteen compositions** — every theme picks a real structure (hero split, poster, magazine,
  bento, terminal, HUD, timeline, sidebar, stacked bands, floating canvas) plus five CSS 3D
  universes: cyberpunk city, orbital system, glass depth, liquid chrome and floating island.
- **Template compatibility checker** — every theme reports, feature by feature, what works in a
  README and what is Pages-only. 3D scenes are never presented as README-compatible: the README
  gets a static PNG/GIF fallback and the Pages site gets the interactive composition. The export
  stays script-free (no WebGL, no custom JavaScript).
- **Animation engine** — an independent CSS motion layer (presets, entrances, interactions,
  effects, animated backgrounds and a per-zone timeline) applied to any theme, fully disabled by
  `prefers-reduced-motion` and with a `none` preset for static output.
- **Theme Mixer** — combine a base theme with a secondary palette, a component style, a background
  and a motion pack; conflicts are resolved and reported, then the mix is saved as a normal theme.
- **Portable theme bundles** — every ZIP includes a dependency-free static demo (`site/`) with
  `.nojekyll`, ready to push to GitHub Pages. Themes are presentation-only and never own profile
  content.
- **Shared footer** — brand, product, resources, community and legal columns, open-source strip,
  copyright bar and a real smooth “Back to top”. A Buy Me a Coffee block sits above the columns and
  stays hidden until `NEXT_PUBLIC_BUYMEACOFFEE_URL` is configured (no invented payment link).
- **12 dashboard pages**, responsive layout, skeleton loaders, accessible components.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS, shadcn-style components on Radix primitives |
| Database | PostgreSQL + Prisma ORM |
| Auth | GitHub OAuth 2.0 Authorization Code + PKCE (no Auth.js dependency) |
| GitHub API | `@octokit/rest`-compatible REST calls (Contents API, Repositories API) |
| Validation | Zod on every mutation |
| AI | OpenAI-compatible chat completions |

## Getting started

### 1. Requirements

- Node.js 20+
- PostgreSQL 14+

### 2. Install

```bash
npm install
cp .env.example .env
```

### 3. Create a GitHub OAuth app

Go to **GitHub → Settings → Developer settings → OAuth Apps → New OAuth App**:

- **Application name**: GitHub Skin Studio (or anything you like)
- **Homepage URL**: `http://localhost:3000`
- **Authorization callback URL**: `http://localhost:3000/api/auth/github/callback`

Copy the Client ID and Client Secret into `.env`.

### 4. Configure environment

```bash
APP_URL="http://localhost:3000"
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/github_skin_studio?schema=public"

GITHUB_CLIENT_ID="..."
GITHUB_CLIENT_SECRET="..."
GITHUB_OAUTH_SCOPES="user user:email public_repo"

# openssl rand -base64 32
AUTH_SECRET="..."
# openssl rand -base64 32 (must decode to 32 bytes)
TOKEN_ENCRYPTION_KEY="..."

# Optional — enables the AI Profile Generator
ZAI_API_KEY=""
ZAI_API_BASE="https://api.z.ai/api/paas/v4"
ZAI_MODEL="glm-4.6"
```

### 5. Create the schema and run

```bash
npm run db:deploy   # applies the versioned migrations in prisma/migrations
npm run dev
```

### 6. Verify

```bash
npm run typecheck
npm test          # renderers, diff, skin config, theme format, audit, health and i18n
npm run i18n:check # translation coverage, missing keys, interpolation drift
npm run build
```

Open <http://localhost:3000> and click **Continue with GitHub**.

## How publishing works

1. The server reads `username/username` and its `README.md` (content + blob SHA).
2. The README is generated from the saved skin and a line diff is computed.
3. The user reviews the rendered/raw README and confirms.
4. If the repository is missing, it is created only after explicit consent.
5. The Contents API commits with the SHA captured in step 1 — if the README changed in the
   meantime, GitHub rejects the write and nothing is overwritten.
6. The previous README and config are stored in `SkinVersion`, and a `Deployment` row records the
   commit.

## Project structure

```
prisma/schema.prisma          Users, connections, sessions, skins, versions, deployments, likes
src/app/                      Landing, login, docs, dashboard pages, OAuth + AI routes, share pages
src/components/               UI kit, editor, preview, dashboard shell, marketplace
src/lib/                      env, db, crypto, session, github, rate-limit, diff, ai
src/lib/skin/                 Zod schema, templates, widget/tech catalogs, README renderer
src/lib/themes/               Theme contract, migrations, built-ins, conversion, site export, IO
src/lib/audit/                Profile audit: scoring, findings, skills, projects, README styles
src/lib/health/               Repository scan: fetch bounds, rules, OSV, scoring, safe fixes
src/i18n/                     Locale config, catalogs, server/client i18n, Intl formatters, coverage
src/app/dashboard/themes/     Theme Library, Theme Builder, import flow
src/app/theme/[slug]/         Public community theme page
src/server/actions/           Skin CRUD, marketplace, deployment, account actions
src/middleware.ts             Dashboard route protection
public/theme.schema.json      Language-neutral JSON Schema for external validators
ARCHITECTURE.md               Target frontend/backend split, API contract, migration phases
THEME_FORMAT.md               Universal theme format and compatibility policy
```

## Theme Studio

Themes are portable JSON documents (`schemaVersion: "1.1.0"`, 1.0.0 still accepted) stored in
PostgreSQL. The builder covers colors, composition, motion, typography, component geometry,
banners, widgets, metadata and an advanced JSON editor with custom CSS variables. Explicit saves
create a snapshot; autosaves update the working document. Applying a theme converts it into a skin
configuration and then uses the same README generator and GitHub publishing flow as skins.

Each theme renders twice: a README (colors, badges, divider, typography weights — GitHub strips
CSS, so composition and motion degrade to documented Markdown fallbacks) and a static GitHub Pages
mini-site generated from the same document (`site/` in every ZIP, CSS-only animations, no
JavaScript). The theme page embeds that exact Pages document at desktop and mobile widths.

The theme engine is deliberately separate from the README generator. A theme is presentation only:
applying it to an existing skin replaces colors, divider and header artwork while preserving the
profile's texts, socials, sections, tech stack, widgets and footer. Widget toggles in a theme are
defaults used only when creating a new skin. The renderer consumes `SkinConfig` alone.

Import is data-only: scripts, `javascript:` URLs and HTML are rejected; remote imports require
HTTPS, resolve DNS to block private networks, re-validate redirects and cap documents at 200 KB.
ZIP archives are read in the browser and only `theme.json` is consumed.

## Architecture & GitHub Pages

The current app is full-stack Next.js. The target architecture is a static React frontend on
GitHub Pages talking to an external API that owns OAuth, encrypted tokens, AI, Prisma and GitHub
publishing. The theme JSON contract is the boundary between both.

Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the target diagram, API surface, security
invariants and migration phases. The platform itself is **not** static-exportable yet: server
actions, cookies, middleware and Prisma must first move behind the API. Theme demo pages are
already GitHub Pages-ready through the `site/` folder included in every ZIP export.

## Security notes

- Access tokens never reach the browser; the session cookie is httpOnly, SameSite=Lax and
  `Secure` in production.
- OAuth uses PKCE (S256) and a single-use state cookie.
- Minimal scopes: `read:user`, `user:email`, `public_repo` (no private repository access).
- Every server action re-checks ownership before reading or mutating a skin.
- Mutations validate input with Zod; AI and deployment endpoints are rate-limited.
- To rotate `TOKEN_ENCRYPTION_KEY`, existing tokens become unreadable and users must reconnect.

## Deployment

Vercel-specific instructions, environment matrix, custom-domain DNS, OAuth
callbacks and the production checklist are in [`DEPLOYMENT.md`](./DEPLOYMENT.md).

Short version:

1. Commit and push `main`; Vercel only deploys pushed commits.
2. Set all environment variables in the hosting dashboard, starting with
   `APP_URL=https://your-domain.com`.
3. Run `npm run db:deploy` against the production database. The schema is
   versioned in `prisma/migrations`; a database created by an older release
   (with `db push`) must be baselined once — see `DEPLOYMENT.md` §8.
4. Set the GitHub OAuth callback URL to
   `https://your-domain.com/api/auth/github/callback` and keep `APP_URL` equal to
   the canonical host.
5. Run `npm run deploy:check` before deploying; it validates the URL, database,
   secrets and OAuth scopes without printing any secret.

`APP_URL` is used by `metadataBase`, canonical URLs and the sitemap. Since
`sitemap.xml` and `robots.txt` are prerendered at build time, redeploy after
changing it.

If your provider requires a connection pooler (PgBouncer, Prisma
Postgres local dev), append `?pgbouncer=true` to `DATABASE_URL` so Prisma disables prepared
statements.

## Known limitations

- The platform frontend is not yet hosted on GitHub Pages; see `ARCHITECTURE.md`. Theme demo
  pages are static and Pages-ready, but the full app still requires a Node runtime and PostgreSQL.
- The in-memory rate limiter is per process; use Redis/Upstash for multi-region deployments.
- GitHub profiles cannot be styled with custom CSS. Skins customize the README and the images it
  embeds (stats cards, banners, badges), which is the supported surface.
- Widget images are served by third-party public services (github-readme-stats, streak-stats,
  shields.io, komarev) and require network access in the browser.
- The AI generator requires an API key; without it the feature returns a clear 503 and the rest of
  the app keeps working.

## License

MIT — see [LICENSE](./LICENSE). Not affiliated with GitHub, Inc.
