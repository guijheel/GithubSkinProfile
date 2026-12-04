# 08 — API et services

## Deux familles d’entrées

1. **Route handlers HTTP** (`src/app/api/**/route.ts`) : utilisés par le navigateur, GitHub et les liens de téléchargement.
2. **Server Actions** (`src/server/actions/*.ts`) : fonctions RPC appelées directement par les composants clients Next.js, jamais exposées comme endpoints REST publics.

Toutes les Server Actions retournent une forme discriminée :

```ts
type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };
```

## Route handlers HTTP

### `GET /api/auth/github`

| Élément | Valeur |
| --- | --- |
| Fichier | `src/app/api/auth/github/route.ts` |
| Runtime | Node.js, `force-dynamic` |
| Auth requise | non |
| Paramètres | `next` (chemin interne optionnel) |
| Cookies posés | `gss_oauth_state`, `gss_oauth_verifier`, `gss_oauth_next` (httpOnly, SameSite=Lax, 10 min) |
| Rate limit | 30 requêtes/min/IP |
| Réponse | redirection 302 vers GitHub ou `/login?error=...` |
| PKCE | `state` 16 octets hex, `verifier` 32 octets base64url, `challenge` S256 |
| Scopes | `GITHUB_OAUTH_SCOPES` (défaut `read:user user:email public_repo`) |
| Appelants | header public, login, boutons d’installation |

### `GET /api/auth/github/callback`

| Élément | Valeur |
| --- | --- |
| Fichier | `src/app/api/auth/github/callback/route.ts` |
| Auth requise | non (validation state) |
| Paramètres | `code`, `state`, `error?` |
| Vérifications | présence du code et du state, égalité en temps constant avec le cookie |
| Effets | échange du code, lecture `/user` et `/user/emails`, upsert `User`, `GitHubConnection`, `Session` |
| Cookies supprimés | les trois cookies OAuth |
| Succès | redirection vers `next` sûr (défaut `/dashboard`) |
| Erreurs | `access_denied`, `missing_code`, `invalid_state`, `oauth_failed` |
| Appelant | GitHub |

### `POST /api/ai/readme`

| Élément | Valeur |
| --- | --- |
| Fichier | `src/app/api/ai/readme/route.ts` |
| Auth requise | session (`getCurrentUser`) |
| Content-Type | `application/json` |
| Taille max | 16 384 octets (`Content-Length`) |
| Rate limit | 5/min par utilisateur |
| Corps | `{ role, skills, highlights?, tone? }` |
| Validation | `role` 2–120, `skills` 2–500, `highlights` ≤ 1000, `tone` ∈ `professional|friendly|concise|playful` |
| Succès | `200 { markdown: string }` |
| Erreurs | `400` JSON invalide, `401` non connecté, `413` trop volumineux, `422` validation, `429` rate limit + `Retry-After`, `502` fournisseur, `503` `AI_NOT_CONFIGURED` |
| Appelant | `AiGeneratorDialog` |

### `GET /api/themes/[id]/export`

| Élément | Valeur |
| --- | --- |
| Fichier | `src/app/api/themes/[id]/export/route.ts` |
| Auth requise | non pour un thème public ou intégré ; session + propriétaire pour un thème privé |
| Paramètres | `id` (cuid ou `builtin:<slug>`), `format=json|zip` |
| Rate limit | 60/min/IP |
| Validation | `parseThemeDocument` |
| Réponse JSON | `application/json`, `Content-Disposition: attachment`, `Cache-Control: private, no-store` |
| Réponse ZIP | `application/zip`, archive `buildThemeZip` |
| Effet | incrémente `Theme.downloads` pour un thème en base |
| Erreurs | `403` thème privé, `404` introuvable, `422` document invalide, `429` rate limit |
| Appelants | `ThemePublicActions`, cartes de thème |

## Server Actions — compte et session

### `src/server/actions/account.ts`

| Fonction | Entrée | Auth | Effets | Erreurs |
| --- | --- | --- | --- | --- |
| `syncGithubProfile()` | — | session + jeton | met à jour le profil local depuis GitHub | GitHub non connecté, échec API |
| `syncProfileForm()` | FormData (ignoré) | session | wrapper de formulaire puis `syncGithubProfile` | redirection |
| `updateSettings(input)` | `{ autoSync: boolean }` validé Zod | session | met à jour `User.autoSync` | validation |
| `disconnectGithub()` | — | session | supprime `GitHubConnection` | session |
| `logout()` | — | session | supprime `Session`, efface cookie, redirige | — |

## Server Actions — skins

### `src/server/actions/skins.ts`

| Fonction | Entrée | Effets |
| --- | --- | --- |
| `createSkin(input)` | `{ name, description?, templateId? }` | crée `Skin`, slug unique, active si première |
| `updateSkin(input)` | `{ id, name, description, config }` | valide et met à jour configuration + couleurs |
| `setActiveSkin(skinId)` | id | désactive les autres skins puis active celle-ci (transaction) |
| `duplicateSkin(skinId)` | id | copie la skin pour l’utilisateur |
| `deleteSkin(skinId)` | id | supprime la skin propriétaire |
| `setSkinVisibility(skinId, isPublic)` | id + booléen | publie/dépublie dans le marketplace |
| `toggleSkinLike(skinId)` | id | crée/supprime `SkinLike`, retourne `{ liked }` |
| `setWidgetEnabled(skinId, widgetId, enabled)` | ids + booléen | met à jour `config.widgets[widgetId].enabled` |
| `installSkin(skinId)` | id | copie une skin publique dans la bibliothèque, incrémente `installs` |

Toutes vérifient la propriété sauf `installSkin` (skin publique non possédée) et `toggleSkinLike` (skin publique).

## Server Actions — déploiement

### `src/server/actions/deploy.ts`

| Fonction | Entrée | Auth / limites | Retour |
| --- | --- | --- | --- |
| `prepareDeployment(skinId)` | id | session, propriété, scope `public_repo`/`repo` | `DeploymentPreview` (dépôt, README actuel/suivant, SHA, diff) |
| `applyDeployment(input)` | `{ skinId, expectedSha, createRepo, confirmed: true }` | session, rate limit 10/min, scope d’écriture | `{ commitUrl, commitSha, repoUrl, repository }` |
| `restoreVersion(versionId)` | id | session, propriétaire | met à jour la skin depuis le snapshot |
| `deleteVersion(versionId)` | id | session, propriétaire | supprime le snapshot |

`DeploymentPreview` contient : `repository`, `repoUrl`, `repoExists`, `repoPrivate`, `branch`, `currentReadme`, `nextReadme`, `sha`, `diff`.

## Server Actions — thèmes

### `src/server/actions/themes.ts`

| Fonction | Entrée | Effets / retours |
| --- | --- | --- |
| `createTheme(input)` | `{ document, source? }` | valide, slugifie, crée `Theme`, retourne `{ id }` |
| `saveTheme(input)` | document + `themeId` + `createVersion` | met à jour le document ; crée une `ThemeVersion` si demandé |
| `duplicateTheme(source)` | id ou `builtin:slug` | copie dans la bibliothèque |
| `deleteTheme(themeId)` | id | supprime le thème propriétaire |
| `setDefaultTheme(themeId)` | id | un seul thème par défaut par utilisateur |
| `toggleThemeFavorite(themeId)` | id | bascule `isFavorite` |
| `setThemeVisibility(themeId, isPublic)` | id + booléen | publie/dépublie |
| `importTheme(input)` | JSON validé | migrate + valide + crée |
| `previewRemoteTheme(input)` | `{ url }` ou `{ owner, repo }` | récupère et valide sans écrire |
| `restoreThemeVersion(themeId, versionId)` | ids | recharge le snapshot |
| `applyTheme(input)` | `{ source, skinId? }` | applique la présentation à une skin ou en crée une |
| `toggleThemeLike(themeId)` | id | crée/supprime `ThemeLike` |
| `rateTheme(themeId, value)` | id + note | upsert `ThemeRating` |
| `publishThemeToGithub(themeId, repoName?)` | id + nom | crée/réutilise un dépôt, écrit `README.md` et `theme.json`, rate limit 5/min |

## Server Actions — audit

### `src/server/actions/audit.ts`

| Fonction | Entrée | Limites | Effets |
| --- | --- | --- | --- |
| `runProfileAudit(positioningInput?)` | texte ≤ 160 | 6/min | collecte GitHub, analyse, crée `ProfileAudit` |
| `generateAuditReadme(input)` | `{ auditId, styleId, projects[] }` ≤ 6 projets | — | génère le Markdown sans écrire |
| `applyAuditChanges(input)` | `{ auditId, bio?, applyReadme?, styleId?, projects? }` | 5/min | snapshots, `PATCH /user`, publication README |
| `listProfileSnapshots()` | — | — | 20 derniers snapshots |
| `restoreProfileSnapshot(snapshotId)` | id | — | réécrit les valeurs et marque `restoredAt` |

## Server Actions — santé de dépôt

### `src/server/actions/health.ts`

| Fonction | Entrée | Limites | Effets |
| --- | --- | --- | --- |
| `listAuditableRepositories()` | — | — | `GET /user/repos?per_page=100&sort=pushed&affiliation=owner,collaborator,organization_member` |
| `scanRepositoryHealth(input)` | `{ owner, repo, mode }` | 4/min | snapshot, OSV, rapport, `RepoAudit`, propositions, historique |
| `applyHealthFixes(input)` | `{ owner, repo, fixIds[] }` | 3/min | relit, vérifie les ids, branche + commits + PR |
| `listRepoAudits(owner, repo)` | noms | — | 10 derniers scans |
| `exportHealthReport(auditId)` | id | — | `{ filename, markdown }` |

## Services internes

### `src/lib/github.ts`

Client REST GitHub sans SDK, basé sur `fetch`.

| Fonction | Endpoint / rôle |
| --- | --- |
| `githubRequest<T>(path, token, init?)` | requête générique, en-têtes `Authorization`, `Accept`, `X-GitHub-Api-Version`, erreurs `GithubApiError` |
| `fetchGithubProfile(token)` | `GET /user` |
| `fetchPrimaryEmail(token)` | `GET /user/emails`, choisit l’email primaire vérifié |
| `updateGithubProfile(token, input)` | `PATCH /user` |
| `githubOauthUrl(state, challenge)` | construit l’URL d’autorisation |
| `exchangeGithubCode(code, verifier)` | `POST /login/oauth/access_token` |
| `saveGithubConnection(params)` | chiffre et upsert la connexion |
| `getGithubToken(userId)` | lit et déchiffre le jeton |
| `inspectProfileRepository(username, token)` | dépôt `username/username`, README, SHA, branche |
| `createProfileRepository(username, token)` | crée le dépôt de profil |
| `putReadme(params)` | `PUT /repos/:owner/:repo/contents/README.md` |
| `listReadmeCommits(...)` | `GET /commits` |
| `getRepository(...)` / `createUserRepository(...)` | dépôts génériques (publication de thème) |
| `getFileSha(...)` / `putFile(...)` | contenus génériques (thème, correctifs) |

### `src/lib/ai.ts`

- `aiConfigured()` : vrai si `ZAI_API_KEY` est présent.
- `generateReadmeMarkdown(input)` : POST `${ZAI_API_BASE}/chat/completions`, modèle `ZAI_MODEL` (défaut `glm-4.6`), timeout 30 s, réponse nettoyée et tronquée à 8 000 caractères.
- `AiNotConfiguredError` : erreur typée pour le route handler.

### `src/lib/crypto.ts`

| Fonction | Rôle |
| --- | --- |
| `encryptToken(plaintext)` | AES-256-GCM, clé dérivée de `TOKEN_ENCRYPTION_KEY` |
| `decryptToken(payload)` | déchiffrement, échec si clé ou format invalide |
| `randomToken(bytes = 32)` | base64url aléatoire |
| `sha256(value)` | empreinte SHA-256 encodée en base64url |
| `base64url(buffer)` | encodage URL-safe |
| `safeEqual(a, b)` | comparaison en temps constant |

### `src/lib/rate-limit.ts`

- Fixed window en mémoire, `Map<string, { count, resetAt }>`.
- Limite par défaut 20/min.
- Prune à 10 000 buckets.
- Utilisé pour OAuth (30/min/IP), IA (5/min/user), déploiement (10/min), export (60/min/IP), audit (6/min, application 5/min), santé (scan 4/min, correctifs 3/min), publication de thème (5/min).
- Non partagé entre instances serverless.

### `src/lib/request-ip.ts`

- Lit `x-forwarded-for`, `x-real-ip`, `cf-connecting-ip` ; retourne `unknown` si absent.

### `src/lib/session.ts` / `session-cookie.ts`

- `SESSION_COOKIE = "gss_session"`.
- `isSessionToken` vérifie 43 caractères base64url avant toute requête base.
- `createSession`, `destroySession`, `getCurrentUser` (mémoïsé par requête), `requireUser`.

### `src/lib/db.ts`

- Singleton Prisma en développement via `globalThis`.
- Adaptateur `PrismaPg`.
- Logs `error`, `warn` en développement, `error` sinon.

### `src/lib/site-links.ts`

- `getSiteLinks()` retourne `{ repository, sponsor, coffee }` uniquement pour des URLs http(s) valides.
- Variables acceptées : `NEXT_PUBLIC_GITHUB_REPO_URL`, `GITHUB_REPO_URL`, `GITHUB_REPOSITORY_URL`, `NEXT_PUBLIC_GITHUB_SPONSORS_URL`, `GITHUB_SPONSORS_URL`, `NEXT_PUBLIC_BUYMEACOFFEE_URL`, `BUYMEACOFFEE_URL`, `VITE_BUYMEACOFFEE_URL`.

### `src/lib/seo.ts`

- Construit les métadonnées structurées : `buildSiteGraph`, `buildSoftwareApplication`, `buildFaqPage`, `buildTechArticle`.
- `getSiteUrl()` dérive de `APP_URL`.

### Moteurs de domaine

| Module | Fonctions principales | Nature |
| --- | --- | --- |
| `src/lib/skin/schema.ts` | `parseSkinConfig`, `validateSkinConfig`, `THEME_PRESETS` | validation et défauts |
| `src/lib/skin/render.ts` | `renderReadme` | génération Markdown |
| `src/lib/skin/templates.ts` | `SKIN_TEMPLATES`, `getTemplate`, `DEMO_PROFILE` | 10 modèles |
| `src/lib/themes/schema.ts` | `parseThemeDocument`, `coerceThemeDocument`, `categoryLabel`, `slugifyTheme` | contrat thème |
| `src/lib/themes/compat.ts` | `migrateThemeInput` | migrations 0.x / 1.x |
| `src/lib/themes/apply.ts` | `applyThemeToSkinConfig`, `themePresentation` | application présentation |
| `src/lib/themes/convert.ts` | `themeToSkinConfig`, `themePreviewConfig` | conversion thème → skin |
| `src/lib/themes/io.ts` | `fetchRemoteTheme`, `fetchThemeFromGithub`, `buildThemeZip`, `parseThemeJsonText` | import/export |
| `src/lib/themes/mixer.ts` | `mixTheme`, `randomMixIds` | composition de thèmes |
| `src/lib/themes/site.ts` | `buildThemeSite` | site statique sans JS |
| `src/lib/audit/analyze.ts` | `analyzeProfile`, `detectSkills`, `rankProjects`, `analyzeReadme` | scoring profil |
| `src/lib/audit/fetch.ts` | `collectAuditInput`, `runAudit` | collecte GitHub |
| `src/lib/audit/readme.ts` | `generateReadme`, `README_STYLES` | 5 styles de README |
| `src/lib/health/fetch.ts` | `fetchRepoSnapshot` | collecte bornée |
| `src/lib/health/scan.ts` | `scanRepository`, `reportToMarkdown` | règles et score |
| `src/lib/health/osv.ts` | `parseManifests`, `queryOsv` | dépendances et avis |
| `src/lib/health/fixes.ts` | `buildFixProposals`, `applyFixProposals` | correctifs additifs |

## Services tiers et intégrations

| Service | Protocole | Authentification | Données échangées | Fichier |
| --- | --- | --- | --- | --- |
| GitHub OAuth | HTTPS form | client ID + secret | code, access token, scopes | `src/lib/github.ts` |
| GitHub REST | HTTPS JSON | Bearer token | profil, dépôts, contenus, PR | `github.ts`, `audit/fetch.ts`, `health/fetch.ts` |
| OSV.dev | HTTPS JSON `POST /v1/querybatch` | aucune | paquets + versions, vulnérabilités | `health/osv.ts` |
| Z.ai | HTTPS JSON | Bearer `ZAI_API_KEY` | messages chat, Markdown | `ai.ts` |
| Services d’images README | GET d’images | aucune | paramètres de couleur, username | URLs générées par `render.ts` |

## Webhooks

Aucun webhook entrant ou sortant n’est implémenté. Les synchronisations sont déclenchées par l’utilisateur (bouton, formulaire, Server Action).

## Codes d’erreur et messages

- Les route handlers renvoient des messages anglais structurés (`{ error, details?, code? }`).
- Les Server Actions renvoient des messages anglais destinés aux toasts.
- Les pages traduisent uniquement les erreurs OAuth et les libellés d’interface via i18next.
- `GithubApiError` expose le statut et le message GitHub ; `applyDeployment` le transmet tronqué à 500 caractères dans `Deployment.error`.

## Limites d’API connues

- Le rate limiter est local au processus.
- L’API GitHub non authentifiée n’est pas utilisée : toutes les opérations de lecture/écriture passent par le jeton de l’utilisateur.
- Les dépôts privés nécessitent le scope `repo`, non demandé par défaut.
- L’export de thème ne vérifie pas l’appartenance pour les thèmes publics, par conception.
- Aucune version d’API partenaire, aucun SDK officiel, aucun client GraphQL.
