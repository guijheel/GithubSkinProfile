# Deployment — Vercel + custom domain

This document prepares the Vercel deployment and the custom-domain switch. It
does **not** claim that any domain, DNS record or certificate is configured:
those steps require your Vercel account, your registrar and the exact domain
name.

## 1. Current architecture (verified in the repository)

| Item | Value |
| --- | --- |
| Framework | Next.js 15.5 (App Router), React 19, TypeScript strict |
| Package manager | npm 10 (`package-lock.json` present) |
| Node | `22.x` declared in `package.json` `engines` |
| Install | `npm ci` (runs `postinstall: prisma generate`) |
| Build | `npm run build` → `prisma generate && next build` |
| Output | `.next` (Next.js default; no custom output directory) |
| Vercel config | `vercel.json` pins the framework preset to `nextjs` |
| Repository | `github.com/guijheel/GithubSkinProfile`, branch `main` |
| Database | PostgreSQL through Prisma 7 (`PrismaPg` adapter); schema versioned in `prisma/migrations` |
| Auth | GitHub OAuth (PKCE + state), session cookie, Node runtime |
| Public URL source | `APP_URL` drives `metadataBase`, canonical URLs, sitemap, robots and the OAuth callback |
| Middleware | redirects `/dashboard/*` to `/login` when no session cookie exists |

The app uses Node.js APIs (`node:crypto`, Prisma) in route handlers and server
actions, so it must **not** be deployed to the Edge runtime.

## 2. Blockers found before deploying

1. **Uncommitted work.** `git status` shows a dirty working tree. A Git-based
   Vercel deployment only sees pushed commits: commit and push `main` first.
2. **`APP_URL` is not production-ready.** It currently falls back to
   `http://localhost:3000`; OAuth, sitemap and canonical URLs would point there.
3. **Local database.** Vercel functions cannot reach `localhost:5432`. A managed
   PostgreSQL (Neon, Supabase, RDS, Railway…) and its **pooled** connection
   string are required.
4. **OAuth scope.** The local `GITHUB_OAUTH_SCOPES` does not include `user`;
   profile bio updates would be rejected. Use `user user:email public_repo`.
5. **Schema creation.** Apply the versioned migrations with
   `npm run db:deploy` against the production database (§8). A database created
   with the old `db push` workflow must be baselined once first.
6. **In-memory rate limiter.** Limits are per warm serverless instance, not
   global. Acceptable for launch; use Upstash/Redis later if strict limits matter.

Run the automated check at any time:

```bash
npm run deploy:check
```

It reads `.env` (values are never printed), validates the canonical URL,
database URL, secrets, OAuth scopes and public-prefix safety, warns about
uncommitted changes, then exits non-zero on blocking errors.

## 3. Vercel project settings

Import the GitHub repository at <https://vercel.com/new>, then set:

| Field | Value |
| --- | --- |
| Framework preset | **Next.js** (pinned by `vercel.json`; must never stay on *Other*) |
| Root directory | `.` |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | *(leave empty — Next.js default)* |
| Node.js version | **22.x** (matches `engines`) |
| Production branch | `main` |

Deployment behaviour (Vercel defaults):

- every push to `main` → production deployment;
- every pull request → preview deployment;
- every other branch → preview deployment.

The repository contains a minimal `vercel.json` whose only job is
`"framework": "nextjs"`. It overrides the project's Framework Preset, which is
what keeps a deployment from silently becoming a static site: with the *Other*
preset Vercel never runs `next build` and serves `public/` or `.` as-is, so every
App Router route (`/`, `/dashboard`, `/robots.txt`, API routes) returns
`404 NOT_FOUND` while `public/` files keep working.

## 4. Environment variables

Vercel → Project → Settings → Environment Variables. Set values per environment
(Production / Preview / Development). Never paste secrets into `NEXT_PUBLIC_*`.

| Variable | Production | Preview | Secret | Notes |
| --- | --- | --- | --- | --- |
| `APP_URL` | `https://<votre-domaine>` | `https://<projet>-git-main-<team>.vercel.app` or the stable preview alias | no | Must match the OAuth callback host |
| `DATABASE_URL` | pooled production URL | separate preview database recommended | **yes** | Add `sslmode=require`; use port 6543/pgbouncer for serverless |
| `AUTH_SECRET` | `openssl rand -base64 32` | separate value | **yes** | 32+ bytes |
| `TOKEN_ENCRYPTION_KEY` | `openssl rand -base64 32` | separate value | **yes** | Must decode to exactly 32 bytes |
| `GITHUB_CLIENT_ID` | production OAuth app | preview OAuth app | no | |
| `GITHUB_CLIENT_SECRET` | production OAuth app | preview OAuth app | **yes** | |
| `GITHUB_OAUTH_SCOPES` | `user user:email public_repo` | same | no | `repo` only if private repositories are scanned |
| `CRON_SECRET` | `openssl rand -hex 32` | separate value | **yes** | Vercel Cron sends it as a Bearer token to `/api/cron/cleanup`; without it the endpoint always answers 401 |
| `SENTRY_DSN` | optional | optional | **yes** | Errors are always written as JSON logs; with a DSN they are also posted to Sentry, token-scrubbed |
| `CSP_REPORT_ONLY` | unset | unset | **yes** | `"true"` serves the policy as `Content-Security-Policy-Report-Only` during a rollout; unset enforces it |
| `CSP_REPORT_URI` | optional | optional | **yes** | Collector for CSP reports, https only |
| `ZAI_API_KEY` / `ZAI_API_BASE` / `ZAI_MODEL` | optional | optional | key is secret | AI README generation stays disabled without a key |
| `NEXT_PUBLIC_GITHUB_REPO_URL` | official repository | same | no | Enables footer GitHub links |
| `NEXT_PUBLIC_BUYMEACOFFEE_URL` | support page | same | no | Footer support block stays hidden when empty |
| `NEXT_PUBLIC_GITHUB_SPONSORS_URL` | optional | optional | no | Second footer link |

`APP_URL` is read at request time, so changing it only requires a redeploy
(or none, for server-rendered pages). `NEXT_PUBLIC_*` values are inlined at
build time: changing them requires a new deployment.

## 5. GitHub OAuth configuration

GitHub OAuth apps accept **one** callback URL, so use one app per environment:

| Environment | Homepage URL | Authorization callback URL |
| --- | --- | --- |
| Development | `http://localhost:3000` | `http://localhost:3000/api/auth/github/callback` |
| Production | `https://<votre-domaine>` | `https://<votre-domaine>/api/auth/github/callback` |
| Preview | preview URL | `https://<preview-host>/api/auth/github/callback` |

Because preview hostnames change per deployment, either:

- create a **stable preview alias** in Vercel and use it as `APP_URL` for
  Preview, or
- create a dedicated OAuth app for previews and accept that only its configured
  host can sign in.

After changing scopes or callback URLs, sign out and reconnect GitHub so the new
scopes are granted. GitHub redirects are matched exactly, including protocol and
trailing path — a `www` mismatch produces `redirect_uri_mismatch`.

## 6. Custom domain and DNS

**The domain is not known to this repository and must not be invented.** Provide
the exact domain you purchased; the steps below use `<votre-domaine>`.

1. Vercel → Project → Settings → **Domains** → Add.
2. Add `<votre-domaine>` **and** `www.<votre-domaine>`.
3. Choose **one canonical host**. Recommended: apex `<votre-domaine>` as primary,
   `www` configured to **redirect permanently (308)** to the apex.
4. Vercel displays the exact DNS values for this project. Use those, not generic
   ones. The common configuration is:

| Type | Name | Value (verify in Vercel) | Purpose |
| --- | --- | --- | --- |
| `A` | `@` | `76.76.21.21` | apex |
| `CNAME` | `www` | `cname.vercel-dns.com` | www |

5. At your DNS provider:
   - remove conflicting `A`/`AAAA` records for `@` and any `CNAME` on `www`;
   - do **not** change nameservers unless Vercel explicitly asks for it;
   - do **not** delete or modify `MX`, `SPF`, `DKIM`, `DMARC` or any email
     records — email and hosting are independent here.
6. Set `APP_URL` to the canonical host (`https://<votre-domaine>`), with no
   trailing slash and no `www` unless `www` is the canonical host.
7. Wait for Vercel to show **Valid Configuration**, then check propagation:

```bash
nslookup <votre-domaine>
nslookup www.<votre-domaine>
```

Do not add a Next.js redirect between apex and www: Vercel already performs the
domain-level redirect and a second rule can create a loop.

## 7. HTTPS / SSL

Vercel issues and renews the certificate automatically once DNS is valid.
Expected state after validation:

- `https://<votre-domaine>` and `https://www.<votre-domaine>` serve a valid
  certificate;
- HTTP redirects to HTTPS (Vercel “Redirect to HTTPS” setting);
- the app already sets `Secure`, `HttpOnly`, `SameSite=Lax` cookies in
  production, so sessions only travel over HTTPS;
- `Strict-Transport-Security` is sent by `next.config.ts` over HTTPS;
- no mixed content: all images and badges are `https://` URLs.

Certificate issuance cannot be verified from this repository; confirm it in the
Vercel Domains panel and with `curl -I https://<votre-domaine>`.

## 8. Database and schema

1. Create the managed PostgreSQL database and copy the **pooled** connection
   string into `DATABASE_URL` for Production and Preview.
2. Apply the committed migrations, from your machine, with the production
   `DATABASE_URL` exported:

```bash
npm run db:deploy   # prisma migrate deploy: applies prisma/migrations/*
```

### Empty database

`npm run db:deploy` creates the whole schema from `prisma/migrations`:
`0_init` (baseline generated from the schema) and `1_indexes`.

### Database that already exists (`db push` era)

Those databases contain the tables but no `_prisma_migrations` history, so
`migrate deploy` would try to recreate them. Record the baseline as already
applied, **once**, then let Prisma run the remaining migrations:

```bash
npx prisma migrate resolve --applied 0_init
npm run db:deploy        # applies 1_indexes
npx prisma migrate status
```

`1_indexes` drops the old single-column `isPublic` indexes and creates the
composite ones; it is safe on a database created by `db push`. If the schema
drifted in a way that makes it fail, fix the database by hand and then either
re-run `db:deploy` or, when the target state is already reached, record it with
`npx prisma migrate resolve --applied 1_indexes`.

Never use `db push` on that database: it would leave the migration history
behind the real schema.

Prisma 7 specifics: `prisma.config.ts` reads `DATABASE_URL` (via `dotenv`) and
`src/lib/db.ts` connects through `@prisma/adapter-pg`. The generated client is
written to `src/generated/prisma` (gitignored) by `prisma generate`, which runs
on `postinstall` and before `build`/`typecheck`. Never run `npx prisma@latest`
against this schema: a future major CLI rejects the current configuration. The
pinned `npm run db:deploy` always uses the project version.

`db push` is no longer part of the workflow: it cannot express the history the
production database needs and can drop data. For a disposable local database,
`npm run db:migrate` (which uses `prisma migrate dev`) is the supported command
and also writes new migration files.

Migration files are applied by CI from an empty database before every merge, so
the committed history is proven to build the schema on its own.

3. Optionally seed nothing: the app creates users on first GitHub sign-in.

## 8bis. Observability and scheduled maintenance

| Piece | Behaviour |
| --- | --- |
| `GET /api/health` | Pings PostgreSQL, returns `{ status: "ok" }` (200) or `{ status: "degraded" }` (503). `noindex`, no cache, no detail, not rate limited, so a probe cannot lock itself out |
| Logs | `src/lib/logger.ts` writes one JSON object per line, masks token/secret/authorization/cookie keys and GitHub token patterns |
| Sentry | Optional: only active when `SENTRY_DSN` is set; the payload is scrubbed with the logger rules; every failure is swallowed |
| Error boundaries | `src/app/error.tsx`, `src/app/dashboard/error.tsx`, `src/app/global-error.tsx`: localized, retry button, Vercel `digest` only, never a stack trace |
| Cron | `vercel.json` calls `/api/cron/cleanup` daily at 03:00 UTC with `Authorization: Bearer $CRON_SECRET`; it deletes expired sessions and `ProfileAudit`/`RepoAudit` rows older than 90 days |

Test the cron by hand with the production secret:

```bash
curl -i -H "Authorization: Bearer $CRON_SECRET" https://<votre-domaine>/api/cron/cleanup
```

## 8ter. Content Security Policy

Application pages do **not** use a static header. `src/middleware.ts` builds a
policy per request with a fresh base64 nonce (`src/lib/csp.ts`):

```
default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self';
form-action 'self' https://github.com;
script-src 'self' 'nonce-<fresh>' 'strict-dynamic'; style-src 'self' 'unsafe-inline';
img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self';
media-src 'self' https:; frame-src 'self'; upgrade-insecure-requests
```

The nonce is written to the request headers (`x-nonce` + the policy), which is
how Next.js attaches it to its own inline bootstrap scripts; server-rendered
JSON-LD reads `x-nonce` through `JsonLd`. Development keeps **no** policy, as
before, so React tooling and HMR are not restricted.

Rollout:

1. Deploy with `CSP_REPORT_ONLY=true` (and optionally `CSP_REPORT_URI`) and watch
   the collector or the browser console on `/`, `/docs`, `/dashboard` and a
   theme page.
2. Remove the variable to enforce. Nothing in the app needs `'unsafe-inline'`
   scripts or `'unsafe-eval'` in production; a warning there is a real bug.

`style-src 'unsafe-inline'` is deliberate: the theme preview renders the
generated Pages document in a `srcdoc` iframe, which inherits this policy and
styles itself with an inline `<style>` block.

Theme sites are a separate document and carry their own policy, first in
`<head>`: `default-src 'none'; style-src 'unsafe-inline'; img-src data: https:;
font-src data:; base-uri 'none'; form-action 'none'`. The preview iframe is
`sandbox=""` with `referrerpolicy="no-referrer"`: no scripts, no forms, no
same-origin access. Banner URLs must be https without credentials, and theme
text carrying `<script>` or `javascript:` is rejected at import.

## 9. SEO and routing after the switch

- `metadataBase`, Open Graph URLs, sitemap and robots derive from `APP_URL`.
  `sitemap.xml` and `robots.txt` are prerendered at build time: redeploy after
  changing `APP_URL` or they keep the previous host.
- Canonical URLs are set for `/`, `/docs`, `/theme/<slug>` and `/s/<slug>`.
- `robots.txt` disallows `/dashboard` and `/api`; `sitemap.xml` lists `/`,
  `/docs` and `/login`.
- Private pages stay protected by middleware + server-side session checks.
- Direct refresh on any route works through the App Router (no SPA rewrite
  needed).
- No localized URL prefix exists (see `I18N.md`), so no `hreflang` alternates.

After the domain is live, request indexing in Google Search Console with
`https://<votre-domaine>/sitemap.xml`.

## 10. Production verification checklist

Run after the first deployment and after the DNS switch:

```bash
curl -I https://<votre-domaine>
curl -I https://www.<votre-domaine>
curl -s https://<votre-domaine>/robots.txt
curl -s https://<votre-domaine>/sitemap.xml
```

Then manually verify:

- [ ] apex loads the landing page over HTTPS;
- [ ] www redirects once (308) to the canonical host;
- [ ] `/docs`, `/login`, `/theme/<slug>`, `/s/<slug>` load and refresh directly;
- [ ] `/dashboard` redirects to `/login` when signed out;
- [ ] GitHub sign-in completes: authorize → callback → session → `/dashboard`;
- [ ] sign-out clears the session;
- [ ] publishing a README still works (requires `public_repo`);
- [ ] profile audit can update the bio (requires `user`);
- [ ] project scan works (requires `repo` for private repositories);
- [ ] footer links open the right targets;
- [ ] 404 page renders;
- [ ] mobile layout is usable;
- [ ] Vercel build logs show no Prisma or environment errors;
- [ ] Vercel Functions logs show no `DATABASE_URL`/`TOKEN_ENCRYPTION_KEY` errors.

## 11. Tests and the Playwright suite

The unit suite is split into a `node` project (domain, server actions, route
handlers) and a `jsdom` project (React components). Coverage is enforced at 75 %
of lines for `src/lib/**`:

```bash
npm test          # both projects
npm run coverage  # same, with the coverage gate
```

`npm run test:e2e` and `npm run test:a11y` run Playwright against
`next build && next start`, with a seeded user and session and a local GitHub
stub. They are not a deployment check; they need:

| Requirement | Detail |
| --- | --- |
| `DATABASE_URL` exported | The setup writes a user, a GitHub connection and a session, then deletes them on the next run |
| Migrations applied | `npm run db:deploy` against that database |
| `TOKEN_ENCRYPTION_KEY` exported | The seeded GitHub token is encrypted with the app's own helper |
| Chromium | `npx playwright install chromium` once per machine |

`GITHUB_API_BASE_URL` and `E2E_STUB=1` are set **by `playwright.config.ts`** for
the test server only. Never put them in the deployment environment: they redirect
GitHub REST calls (and the access token) to the stub, and `npm run deploy:check`
rejects them.

## 12. What still requires manual action

These cannot be done from this workspace:

1. Provide the exact domain name.
2. Commit and push the current work to `main` (the deployment only sees pushed
   commits). Pushing was not performed here.
3. Create/import the Vercel project and add the environment variables above.
4. Create or update the GitHub OAuth app(s) with the production callback.
5. Add the domain in Vercel and the DNS records at the registrar.
6. Wait for DNS validation and the certificate, then run the checklist.

Until steps 1–6 are confirmed in Vercel and at the registrar, the domain is
**not** configured and this deployment is **not** live.
