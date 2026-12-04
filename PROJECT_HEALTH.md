# Project Health — repository audit

`Developer tools → Project Health` (`/dashboard/project-health`) scans a GitHub repository and
returns a scored, evidence-based report.

> Everything is **static**. Repository code is never executed, no dependency is installed, no npm
> script runs. Only the GitHub REST API and OSV.dev are called.

## What is collected

| Source | Endpoint | Bounds |
| --- | --- | --- |
| Repository metadata | `GET /repos/:owner/:repo` | — |
| Commit SHA | `GET /repos/:owner/:repo/commits?per_page=1` | Pins the scan to one commit |
| File tree | `GET /repos/:owner/:repo/git/trees/:sha?recursive=1` | Paths and sizes only |
| File contents | `GET /repos/:owner/:repo/contents/:path?ref=:sha` | Quick ≈ 90 files / 600 KB, Full ≈ 320 files / 2 MB |
| Dependency advisories | `POST https://api.osv.dev/v1/querybatch` | First 80 npm packages |

Directories such as `node_modules`, `.next`, `dist`, `build` and `vendor` are skipped. Binary assets
are only measured by size, never downloaded. Truncation is reported in the result.

## Checks

### Security

Private keys, GitHub/AWS/OpenAI-style tokens, hardcoded credentials, database URLs, committed
`.env*` files, `NEXT_PUBLIC_*SECRET*`, `dangerouslySetInnerHTML`, interpolated SQL, `eval`,
interpolated shell commands, permissive CORS, cookies without flags, open-redirect and SSRF
heuristics, tokens written to logs, Firebase client keys, missing CSP in `next.config`.

Detected secret values are **masked** before leaving the server; the report never contains a full
token.

### Dependencies

- Lockfile presence.
- OSV.dev advisories for the versions pinned in `package.json`.
- If OSV is unreachable, the category is explicitly marked as unverified rather than scored clean.

### Code quality

`any` density, `@ts-ignore`, empty `catch`, console statements, TODO markers, oversized files and
duplicated 8-line blocks (normalized-line hashing across files).

### Performance

Oversized assets committed to the repository, raw `<img>` in a Next.js project, client-component
ratio, blocking synchronous I/O. Real bundle size and Core Web Vitals are **not** measured — they
need a build and a deployment, so they appear as skipped checks.

### Accessibility & SEO

Images without `alt`, inputs without a label, animations without `prefers-reduced-motion`, root
metadata (title, description, Open Graph), sitemap and robots. Colour contrast and the rendered
accessibility tree require a browser and are skipped.

### Repository health

README, LICENSE, `SECURITY.md`, `CONTRIBUTING.md`, CI workflow, Dependabot, tests, `.gitignore`,
Dockerfile `USER`/`:latest` and `npm install` in CI. Branch protection and repository secrets are
not readable with these endpoints and are reported as skipped.

## Scoring

Each category starts at 100 and loses points per finding: **critical 30, high 18, medium 8, low 3,
info 0**. The overall score is the weighted mean of the categories that actually executed:

| Category | Weight |
| --- | --- |
| Security | 25 |
| Dependencies | 15 |
| Code quality | 20 |
| Performance | 15 |
| Accessibility | 10 |
| SEO | 5 |
| Repository health | 10 |

A category with zero executed checks has `score: null` and is displayed as *not scored*. The
global **coverage** value is executed checks ÷ (executed + skipped) and is always shown next to the
score. Scores describe the executed rules, not a certification.

## Fix engine

Only additive files are generated:

- `.gitignore` (create, or append missing environment patterns),
- `SECURITY.md`, `CONTRIBUTING.md`,
- `.github/workflows/ci.yml`,
- `.github/dependabot.yml`.

Flow: the repository is re-read, a branch `skin-studio/health-<id>` is created from the current
commit, files are committed **on that branch only**, and a pull request is opened against the
default branch. Existing files are never overwritten. Closing the pull request leaves the default
branch untouched. Source code, permissions and dependencies are never modified automatically;
findings that need a code change are suggestion-only.

## History and exports

Every scan is stored as `RepoAudit` (user, repository, commit SHA, mode, overall, coverage, finding
count, full JSON report). The dashboard shows the last ten runs, the delta against the previous one,
and exports the report as JSON or Markdown.

Continuous monitoring (scheduled scans, post-commit hooks, notifications) is **not** configured: a
scan only runs when you press *Scan repository*.

## Limits

- Regex heuristics can produce false positives; every finding carries its file, line, effort and
  confidence so it can be verified in context.
- Semgrep/CodeQL taint analysis is not executed, so deep data-flow bugs can be missed.
- Private repositories require the `repo` scope; without it GitHub returns 404 for those repos.
- Large monorepos are truncated; the report states the scanned file count.
- PDF export is not implemented (JSON and Markdown are).
