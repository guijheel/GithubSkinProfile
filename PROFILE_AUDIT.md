# GitHub Profile Audit

The audit module turns a GitHub profile into a scored diagnosis, a set of
reviewable corrections and a generated README. It is built on the rule that
nothing is invented: every sentence, score and suggestion comes from the GitHub
API or from text the user typed.

## Data sources

| Data | Endpoint | Notes |
| --- | --- | --- |
| Profile | `GET /user` | Name, bio, location, company, blog, X handle, counts, account age |
| Repositories | `GET /users/:login/repos` | Up to 100, sorted by last update, owner only |
| README existence | `GET /repos/:login/:repo/readme` | Only the 8 highest-potential repositories are enriched, to respect rate limits |
| Releases (count signal) | `GET /repos/:login/:repo/releases?per_page=1` | Same 8 repositories |
| Profile README | `GET /repos/:login/:login` + `/contents/README.md` | The repository is checked directly, never inferred from the profile preview |

The audit is run from `/dashboard/audit`. Results are stored in
`ProfileAudit` (report + the GitHub data used), so a README can be regenerated
without another round of API calls.

### Not available through the REST API

These are reported as `not available via API`, never estimated:

- GitHub status (and therefore the duplication between bio and status);
- pinned repositories (GraphQL only);
- the contribution calendar and total commit count;
- private repository signals.

## Scoring

Ten weighted categories, each scored 0–100:

| Category | Weight |
| --- | --- |
| Professional identity | 15 |
| Profile description | 15 |
| README quality | 15 |
| Projects showcase | 15 |
| Technologies | 10 |
| Statistics | 10 |
| Visual design | 5 |
| Social links | 5 |
| Responsive design | 5 |
| Accessibility | 5 |

A critical finding removes 35 points from its category, an improvement removes
12. Categories are capped when the object they evaluate does not exist: no
README caps README at 10, visual at 35, responsive at 60 and accessibility at
55. No public repository caps technologies at 30 and projects at 20. An empty
bio caps the description at 30.

Grades: `excellent` ≥ 85, `good` ≥ 70, `average` ≥ 50, `weak` below.

## Corrections

`ProfileFix` describes a field, the current value, the proposed value and why.
Two kinds exist:

- **safe** — normalization only: known misspellings (`Enginer` → `Engineer`,
  `NodeJS` → `Node.js`), casing, duplicated separators, trailing whitespace.
  Content is preserved.
- **suggested** — a bio built from the positioning the user typed in the audit
  form. It is never inferred from repositories and never applied automatically.

Nothing is written before the confirmation dialog, and the current profile
values are saved to `ProfileSnapshot` first.

## README generation

Five styles (`README_STYLES`) share the existing `SkinConfig` renderer:
Premium Developer, Minimal Developer, Futuristic Developer, Creative Portfolio,
Professional Full Stack. Projects are inserted only from repositories the user
selected, with their real description, language, topics and links. Missing
descriptions are shown as “No description on GitHub yet” instead of being
written for the user.

## Applying changes

`applyAuditChanges` requires an explicit selection:

1. validate input and re-read the current audit;
2. write a `ProfileSnapshot` for each kind of change;
3. `PATCH /user` for the bio (requires the `user` OAuth scope);
4. re-check the profile repository and its README SHA, create the repository
   when missing, then `PUT /contents/README.md` using the fresh SHA;
5. revalidate the dashboard.

Restoring a snapshot is the only undo path: `restoreProfileSnapshot` writes the
saved values back and marks the snapshot as restored.

## Required scope

`GITHUB_OAUTH_SCOPES` must include `user` for profile updates. Without it the
audit remains fully functional in read-only mode and the UI explains that
reconnecting is required. `public_repo` is still needed to publish a README.

## Files

- `src/lib/audit/analyze.ts` — scoring, findings, skills, project ranking, README analysis, fixes
- `src/lib/audit/fetch.ts` — GitHub collection with per-repository error isolation
- `src/lib/audit/readme.ts` — five README styles built from audit data
- `src/server/actions/audit.ts` — run, generate, apply, snapshots, restore
- `src/components/audit/profile-audit.tsx` — dashboard, before/after, confirmation
- `src/app/dashboard/audit/page.tsx` — page and snapshot history
