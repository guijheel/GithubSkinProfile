# Architecture

GitHub Skin Studio is currently a **full-stack Next.js application**. The target architecture
separates a static frontend (GitHub Pages) from a stateful backend (OAuth, tokens, AI, GitHub API,
PostgreSQL). The theme JSON contract is the stable boundary between both worlds.

## Target

```
┌─────────────────────────────────────────────┐
│ React / TypeScript frontend (static)        │
│ Theme Studio · Marketplace · Dashboard      │
│ Preview · Import/Export                     │
│ Hosted on GitHub Pages                      │
└──────────────────────┬──────────────────────┘
                       │ HTTPS API + theme JSON
┌──────────────────────▼──────────────────────┐
│ Backend API (external host)                 │
│ GitHub OAuth · encrypted tokens · AI        │
│ GitHub REST · deployments · moderation      │
└───────────────┬─────────────────────────────┘
                │
     ┌──────────┴───────────┐
     │ PostgreSQL           │
     │ users, themes,       │
     │ versions, sessions   │
     └──────────────────────┘
                │
         GitHub OAuth / README / repositories / Pages
```

## Current status

| Area | Today | Target |
| --- | --- | --- |
| Theme format | Done: versioned JSON, migration policy, public JSON Schema, static demo export | Stable contract |
| Theme engine / README renderer | Done: independent, content-preserving application | Unchanged |
| Theme Pages site | Done: every ZIP includes a no-JS `site/` | Optional GitHub API deployment |
| Platform frontend | Next.js App Router, server-rendered pages | Static build on GitHub Pages |
| Backend | Next.js server actions + route handlers in the same app | Separate API service |
| Auth | OAuth Authorization Code + PKCE in Next.js route handlers | Backend-owned OAuth + API sessions |
| Database | Prisma + PostgreSQL | Unchanged, owned by the API |
| GitHub publishing | Server-side Contents API | Unchanged, behind the API |

**The current platform is not deployable with `output: "export"`.** It uses server actions,
httpOnly cookie sessions, middleware, dynamic routes, Prisma and OAuth callbacks. Publishing a
static shell without moving those responsibilities would create non-functional buttons, which is
explicitly out of scope. The migration is a deliberate phase, not a configuration flag.

## Bounded contexts

- `src/lib/themes/` — theme contract, built-ins, migrations, import/export, static site. No
  dependency on Prisma or React.
- `src/lib/skin/` — profile content model and README renderer. No dependency on the theme engine.
- `src/server/actions/` — application services and authorization checks.
- `src/app/` — UI and HTTP entry points. This is the layer to split from the backend.
- `prisma/` — persistence schema.

The theme engine and the README renderer are already independent:

```
ThemeDocument ──applyThemeToSkinConfig──▶ SkinConfig ──renderReadme──▶ Markdown
      │                                      ▲
      └──────── presentation only ───────────┘   content stays in SkinConfig
```

Applying a theme never removes identity, bio, socials, about text, sections, tech stack, widget
choices, footer or custom Markdown. See `src/lib/themes/apply.ts` and its tests.

## Universal theme contract

- Public JSON Schema: [`public/theme.schema.json`](./public/theme.schema.json), served at
  `/theme.schema.json`.
- Format documentation: [`THEME_FORMAT.md`](./THEME_FORMAT.md).
- Current version: `1.1.0` (adds `layout` compositions and the independent `animations` engine).
  All `1.x` documents are accepted and canonicalized; `1.0.0` documents are upgraded with defaults.
  Beta `0.x` documents are migrated from known aliases. Future majors are rejected instead of
  being silently misread.
- `src/lib/themes/layout.ts` emits one structure per composition and `src/lib/themes/mixer.ts`
  merges palettes, component styles, backgrounds and motion packs with deterministic rules.
- Zod validation is authoritative; the JSON Schema is the language-neutral companion for
  third-party validators and independent marketplaces.
- Every export ZIP contains `site/index.html`, `site/styles.css`, `site/theme.json` and
  `.nojekyll`: a static, JavaScript-free GitHub Pages demo.

## Target API surface

The backend contract required by the static frontend:

```
POST   /auth/github/start             PKCE redirect
GET    /auth/github/callback          code exchange, opaque session
POST   /auth/logout
GET    /me                            profile + GitHub connection
GET    /themes                        public marketplace
GET    /themes/:slug                  public details
GET    /me/themes                     private library
POST   /me/themes                     create
PATCH  /me/themes/:id                 update / autosave
POST   /me/themes/:id/versions        snapshot
POST   /me/themes/:id/restore         restore version
POST   /me/themes/:id/apply           create skin or apply presentation
POST   /me/themes/import              validate and import JSON
GET    /themes/:id/export             JSON / ZIP / static site
POST   /me/deployments                render + publish to GitHub
GET    /me/deployments
POST   /ai/profile                    rate-limited generation
```

The static client must never receive GitHub access tokens, the OAuth client secret,
`AUTH_SECRET` or `TOKEN_ENCRYPTION_KEY`. Session transport for a cross-origin static client
requires an explicit decision (httpOnly cookie with CORS credentials, or short-lived API tokens).

## Migration phases

1. **Contract extraction** — done: theme format, migrations, JSON Schema, standalone Pages site.
2. **Service extraction** — move Prisma access and GitHub publishing from server actions into an
   HTTP API with explicit DTOs.
3. **Static frontend** — replace server actions with an API client; replace server pages with
   client-rendered routes; keep theme preview and renderer client-safe.
4. **Deployment** — GitHub Actions build and Pages publish for the frontend; API and PostgreSQL on
   an external host.
5. **Independent marketplace** — consume public theme JSON from any compatible source, including
   repositories and other installations.

## Security invariants

- OAuth Authorization Code + PKCE, state validation, minimal scopes.
- Tokens encrypted at rest (AES-256-GCM), never sent to the browser.
- Ownership and authorization checked on every mutation.
- Imports are data-only: no JavaScript execution, SSRF protection, size limits.
- Rate limits on AI, deployments and publishing.
