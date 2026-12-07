# MASTER PROMPT GLOBAL — GitSkin / GitHub Skin Studio

> **Référentiel de reprise.** Ce document transmet à une nouvelle équipe ou à un agent IA la connaissance nécessaire pour comprendre, maintenir et faire évoluer le projet sans refaire l’analyse. Il décrit le code existant, sans audit, sans refonte et sans proposition d’optimisation.
>
> Documentation détaillée : [`project/01-overview.md`](project/01-overview.md) → [`project/13-development-guidelines.md`](project/13-development-guidelines.md).
> Documents historiques du dépôt : `README.md`, `ARCHITECTURE.md`, `THEME_FORMAT.md`, `I18N.md`, `PROFILE_AUDIT.md`, `PROJECT_HEALTH.md`, `DEPLOYMENT.md`.

---

## 1. Identité du projet

| Élément | Valeur |
| --- | --- |
| Nom produit | **GitSkin** / **GitHub Skin Studio** |
| Package | `github-skin-studio@0.1.0` |
| Nature | Application web SaaS open source, full-stack, mono-dépôt |
| Framework | Next.js 15.5.29, App Router |
| Langage | TypeScript strict |
| Base | PostgreSQL + Prisma 7 |
| Licence | MIT |
| Public | développeurs, mainteneurs, freelances, profils techniques |
| Runtime | Node.js 22.x |

**Objectif** : concevoir visuellement un README de profil GitHub, le prévisualiser, puis le publier dans le dépôt `<username>/<username>` via l’API GitHub, avec diff, confirmation et sauvegarde.

**Ce que GitSkin ne fait pas** : modifier l’interface GitHub, injecter du CSS dans GitHub, exécuter le code des dépôts scannés, héberger le frontend complet sur GitHub Pages. GitHub n’autorise que la personnalisation du README et des images qu’il contient.

---

## 2. Modèle mental en quatre couches

```text
SkinConfig  ──renderReadme──▶  README Markdown  ──API Contents──▶  GitHub
    ▲
    │ applyThemeToSkinConfig (présentation uniquement)
ThemeDocument ──buildThemeSite──▶ site statique sans JavaScript (ZIP)
```

1. **Skin** = contenu du profil.
2. **Theme** = présentation portable (JSON).
3. **Renderer** = `renderReadme()` pour GitHub, `buildThemeSite()` pour une démo Pages.
4. **Publication** = inspection, diff, confirmation, snapshot, commit.

Règle cardinale : **un thème ne possède jamais le contenu du profil**. Appliquer un thème remplace couleurs, séparateur et en-tête ; les textes, sections, réseaux, widgets, stack et footer restent inchangés (`src/lib/themes/apply.ts`).

---

## 3. Stack et dépendances

| Couche | Technologie | Version | Usage |
| --- | --- | --- | --- |
| Framework | Next.js | 15.5.29 | App Router, RSC, route handlers, Server Actions |
| UI | React / React DOM | 19.3.1 | pages et composants |
| TypeScript | TypeScript | ^5.9.2 | strict, `noUncheckedIndexedAccess` |
| Styles | Tailwind CSS | 3.4.19 | design system |
| Primitives | Radix UI | dialog, dropdown, label, slot, switch, tabs | composants accessibles |
| Variantes | class-variance-authority | ^0.7.1 | Button, Badge |
| Classes | clsx + tailwind-merge | ^2.1.1 / ^3.7.3 | `cn()` |
| Icônes | lucide-react | ^1.87.0 | interface |
| Animation | framer-motion | ^12.43.0 | uniquement `Reveal` |
| Toasts | sonner | ^2.0.7 | notifications |
| ORM | Prisma | ^7.10.1 | PostgreSQL |
| Adaptateur | @prisma/adapter-pg + pg | ^7.10.1 / ^8.23.1 | runtime DB |
| Validation | Zod | ^3.25.76 | toutes les entrées |
| Auth | GitHub OAuth + PKCE | API GitHub | aucune lib d’auth |
| Crypto | node:crypto | Node 22 | AES-256-GCM, SHA-256 |
| i18n | i18next + react-i18next | ^27.2.11 / ^18.0.3 | 9 langues |
| Markdown | react-markdown + remark-gfm + rehype-raw + rehype-sanitize | ^10.1.0 / ^4.0.1 / ^7.0.0 / ^6.0.0 | aperçu |
| ZIP | jszip | ^3.10.2 | import/export |
| Tests | Vitest | ^3.2.7 | Node |
| Déploiement | Vercel | — | cible documentée |

Aucun store global, aucune bibliothèque de formulaires, aucun SDK GitHub, aucun ORM alternatif, aucun CSS-in-JS.

---

## 4. Chiffres de référence

| Élément | Quantité |
| --- | --- |
| Fichiers TS/TSX applicatifs (hors `src/generated`) | 162 |
| Lignes TS/TSX applicatives | 29 443 |
| Fichiers dans `src/app` | 37 |
| Fichiers de composants | 51 |
| Modèles Prisma | 14 |
| Thèmes intégrés | 101 (dont 50 thèmes 3D) |
| Catégories de thèmes | 18 |
| Compositions | 15 |
| Modèles de skins | 10 |
| Technologies en badges | 40 |
| Widgets | 7 |
| Langues | 9 |
| Fichiers de tests | 22 |
| Tests au dernier passage documenté | 133 |

> La landing et la page de documentation lisent `BUILTIN_THEME_COUNT` ; le code en contient 101. Toujours se référer à `BUILTIN_THEMES` (`src/lib/themes/builtin.ts`).

---

## 5. Arborescence de référence

```text
prisma/schema.prisma          # 14 modèles
src/middleware.ts             # protection /dashboard
src/app/
  layout.tsx                  # lang/dir, métadonnées, footer, toaster
  page.tsx                    # landing
  docs/page.tsx               # documentation publique
  login/page.tsx              # OAuth
  s/[slug]/page.tsx           # skin publique
  theme/[slug]/page.tsx       # thème public
  api/auth/github/            # start + callback
  api/ai/readme/              # génération IA
  api/themes/[id]/export/     # JSON / ZIP
  dashboard/                  # 17 pages (voir §7)
src/components/
  ui/                         # 9 primitives
  dashboard/                  # shell + cartes/actions
  editor/                     # skin editor, readme builder, IA
  themes/                     # builder, mixer, previews, import
  audit/ health/ i18n/ landing/ public/ seo/ footer/ icons/
  github-preview.tsx markdown.tsx logo.tsx reveal.tsx ...
src/i18n/                     # config, catalogues, provider, formats
src/lib/
  skin/                       # SkinConfig, render, templates, catalog
  themes/                     # ThemeDocument, builtins, io, mixer, site
  audit/                      # collecte, scoring, README
  health/                     # scan, OSV, fixes
  env db crypto session github ai rate-limit diff queries seo
src/server/actions/           # 6 fichiers d'actions
scripts/                      # check-deploy, check-i18n
```

Alias unique : `@/*` → `src/*`.

---

## 6. Contrat de données

### `SkinConfig` — `src/lib/skin/schema.ts`

```ts
{
  version: 1,
  identity: { displayName, headline, bio, location, website, email, socials[≤10] },
  theme: { mode, accent, title, text, badge, background, border, divider },
  header: { variant, bannerUrl, typingLines[≤5], showAvatar, avatarSize, subtitle },
  about: { enabled, title, body },
  widgets: { stats, languages, streak, trophies, activity, visitors, socialBadges },
  techStack: string[≤40],
  sections: { id, title, body, enabled }[≤12],
  footer: { enabled, text },
  customMarkdown: string
}
```

- Couleurs hex `#RGB` ou `#RRGGBB`.
- `parseSkinConfig()` fusionne avec les défauts ; configuration invalide → `defaultSkinConfig`.
- 6 presets : Midnight Purple, Ocean Blue, Neon Green, Cyberpunk, Apple Inspired, Paper.

### `ThemeDocument` — `src/lib/themes/schema.ts`

```ts
{
  schemaVersion: "1.1.0",
  id?, name, description, author, authorUrl, version, category, tags[≤8], license,
  colors: 15 tokens,
  layout: { composition, align, density, maxWidth },
  animations: { preset, entrance, interactions[≤5], effects[≤6], background,
                durationMs, delayMs, intensity, speed, easing, repeat, trigger,
                timeline[≤8] },
  typography: { fontFamily, headingWeight, bodyWeight, headingSize,
                bodySize, letterSpacing, lineHeight },
  components: { borderRadius, shadows, gradients, borders, borderWidth,
                spacing, divider, icons, badges, buttons, cards },
  banner: { variant, imageUrl, height },
  widgets: { stats, languages, streak, trophies, activity, visitors, showIcons, layout },
  advanced: { cssVariables[≤20], markdownStyle, sectionStyle },
  preview: { thumbnail, banner }
}
```

- Version courante `1.1.0` ; tout `1.x` est accepté et normalisé.
- `0.x` migré depuis des alias legacy ; `2.x+` rejeté.
- Limite 200 KB ; archive 5 MB ; seuls `theme.json` d’un ZIP est lu.
- Données uniquement : scripts, HTML, `javascript:` et réseaux privés refusés à l’import.

### Base de données — 14 modèles

`User`, `GitHubConnection`, `Session`, `Skin`, `SkinVersion`, `Deployment`, `Theme`, `ThemeVersion`, `ThemeLike`, `ThemeRating`, `SkinLike`, `ProfileAudit`, `RepoAudit`, `ProfileSnapshot`.

Points essentiels :

- `User.githubId` et `User.username` uniques.
- `GitHubConnection.userId` unique ; jeton chiffré AES-256-GCM.
- `Session.token` unique, expiration 30 jours.
- `Skin.slug` et `Theme.slug` uniques ; `isPublic` indexé.
- `SkinVersion` contrainte `[skinId, version]`.
- Likes et notes uniques par `[ressourceId, userId]`.
- Suppressions en cascade sauf `Deployment.skinId` → `SetNull`.
- **Migrations versionnées** dans `prisma/migrations` : `npm run db:migrate` en développement, `npm run db:deploy` en production.

---

## 7. Pages et routes

### Publiques

| Route | Rôle | SEO |
| --- | --- | --- |
| `/` | landing, démo live, modèles, FAQ | canonical `/`, JSON-LD |
| `/docs` | documentation | canonical, TechArticle |
| `/login` | OAuth, erreurs, variables manquantes | noindex |
| `/s/[slug]` | skin publique, installation | canonical, OG |
| `/theme/[slug]` | thème public, preview Pages, like/note/export | canonical, OG |
| `/robots.txt` | règles | disallow `/dashboard`, `/api` |
| `/sitemap.xml` | `/`, `/docs`, skins et thèmes publics | revalidate 3600 |
| `/manifest.webmanifest` | PWA | — |
| `/theme.schema.json` | JSON Schema public | statique |

### Dashboard (privé, noindex)

`/dashboard`, `/dashboard/audit`, `/dashboard/deployments`, `/dashboard/editor` (redirection), `/dashboard/editor/[id]`, `/dashboard/integration`, `/dashboard/marketplace`, `/dashboard/project-health`, `/dashboard/readme-builder`, `/dashboard/settings`, `/dashboard/skins`, `/dashboard/templates`, `/dashboard/themes`, `/dashboard/themes/[id]`, `/dashboard/themes/import`, `/dashboard/themes/mixer`, `/dashboard/themes/new`, `/dashboard/widgets`.

### Layouts

- `src/app/layout.tsx` : `<html lang={locale} dir={dir}>`, Inter, métadonnées globales, JSON-LD, footer global, `Toaster`.
- `src/app/dashboard/layout.tsx` : session obligatoire, `I18nProvider`, sidebar, topbar, `force-dynamic`, noindex.
- `src/app/dashboard/loading.tsx` : squelettes.

### Protection et redirections

- Middleware sur `/dashboard/:path*` : cookie `gss_session` au format 43 caractères base64url, sinon `/login?next=...`.
- `requireUser()` refait le contrôle dans chaque page/action.
- `/dashboard/editor` → skin active ou `/dashboard/skins`.
- `/login` avec session → `/dashboard`.
- `safeNextPath()` n’accepte que des chemins internes.

---

## 8. API et services

### Route handlers

| Endpoint | Méthode | Auth | Rôle |
| --- | --- | --- | --- |
| `/api/auth/github` | GET | non | state + PKCE S256, cookies 10 min, redirection GitHub |
| `/api/auth/github/callback` | GET | state | échange code, upsert User, connexion chiffrée, session |
| `/api/ai/readme` | POST | session | 5/min, validation, génération Markdown |
| `/api/themes/[id]/export` | GET | publique ou propriétaire | JSON/ZIP, 60/min/IP, incrémente downloads |

### Server Actions (42 fonctions)

| Fichier | Fonctions |
| --- | --- |
| `account.ts` | `syncGithubProfile`, `syncProfileForm`, `updateSettings`, `disconnectGithub`, `logout` |
| `skins.ts` | `createSkin`, `updateSkin`, `setActiveSkin`, `duplicateSkin`, `deleteSkin`, `setSkinVisibility`, `toggleSkinLike`, `setWidgetEnabled`, `installSkin` |
| `deploy.ts` | `prepareDeployment`, `applyDeployment`, `restoreVersion`, `deleteVersion` |
| `themes.ts` | `createTheme`, `saveTheme`, `duplicateTheme`, `deleteTheme`, `setDefaultTheme`, `toggleThemeFavorite`, `setThemeVisibility`, `importTheme`, `previewRemoteTheme`, `restoreThemeVersion`, `applyTheme`, `toggleThemeLike`, `rateTheme`, `publishThemeToGithub` |
| `audit.ts` | `runProfileAudit`, `generateAuditReadme`, `applyAuditChanges`, `listProfileSnapshots`, `restoreProfileSnapshot` |
| `health.ts` | `listAuditableRepositories`, `scanRepositoryHealth`, `applyHealthFixes`, `listRepoAudits`, `exportHealthReport` |

Retour standard :

```ts
type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };
```

### Services externes

- **GitHub REST** : profil, dépôts, README, commits, contenus, PR.
- **OSV.dev** : vulnérabilités npm (`POST /v1/querybatch`, 80 paquets).
- **Z.ai** compatible OpenAI : `chat/completions`, modèle par défaut `glm-4.6`.
- **Images README** : github-readme-stats, streak-stats, profile-trophy, activity-graph, typing-svg, capsule-render, shields.io, komarev.
- Aucun webhook, aucun cron.

---

## 9. Flux critiques

### Authentification

```mermaid
sequenceDiagram
  participant U as Utilisateur
  participant A as /api/auth/github
  participant G as GitHub
  participant C as Callback
  participant DB as PostgreSQL
  U->>A: GET ?next=/dashboard
  A->>A: state + verifier + challenge S256
  A-->>U: cookies httpOnly + redirect
  U->>G: autorise
  G-->>C: code + state
  C->>C: state en temps constant
  C->>G: échange code + verifier
  C->>DB: User + GitHubConnection + Session
  C-->>U: cookie gss_session
```

### Publication

1. `prepareDeployment` : propriété, jeton, scope `public_repo`/`repo`, inspection du dépôt, README actuel, README suivant, SHA, diff.
2. Dialogue : diff + confirmation explicite.
3. `applyDeployment` : rate limit 10/min, création éventuelle du dépôt, refus si inchangé, refus si SHA déplacé, `PUT contents`, `SkinVersion` de l’ancien README, `Deployment`, activation.
4. Échec : `Deployment` `failed`, message tronqué, rien d’autre n’est publié.

### Audit de profil

1. `runProfileAudit` (6/min) : `/user`, 100 dépôts, README/releases des 8 meilleurs, README de profil.
2. `analyzeProfile` : 10 catégories pondérées, constats, compétences, projets, corrections, analyse README.
3. `generateAuditReadme` : 5 styles, projets sélectionnés (≤6).
4. `applyAuditChanges` (5/min) : snapshots, `PATCH /user`, relecture SHA, création dépôt, `PUT README`.
5. Restauration uniquement via `restoreProfileSnapshot`.

### Santé de dépôt

1. `fetchRepoSnapshot` : métadonnées, SHA, arbre, contenus bornés (quick ≈ 90 fichiers/600 KB, full ≈ 320/2 MB), ignore `node_modules`, `.next`, `dist`, `build`, `vendor`.
2. `scanRepository` : 7 catégories, règles statiques, secrets masqués.
3. `queryOsv` : 80 premiers paquets npm.
4. Score : départ 100, malus 30/18/8/3/0 ; moyenne pondérée des catégories exécutées ; `null` si aucun check ; couverture toujours affichée.
5. Correctifs : uniquement `.gitignore`, `SECURITY.md`, `CONTRIBUTING.md`, CI, Dependabot ; branche `skin-studio/health-<id>`, PR, jamais de fichier existant écrasé.

---

## 10. Design system

### Tokens

| Token | Valeur |
| --- | --- |
| background | `#09090B` |
| surface | `#121216` |
| card | `#18181B` |
| border | `#27272A` |
| foreground | `#FAFAFA` |
| muted | `#A1A1AA` |
| accent | `#7C5CFC` |
| accent soft | `#2A2440` |
| blue | `#3B82F6` |
| success | `#22C55E` |
| danger | `#EF4444` |

- Police Inter, mono système.
- Rayons : `lg` contrôles, `2xl` conteneurs.
- Ombres : `shadow-card`, glow violet sur actions.
- Fond : grille `.grid-bg`, halo `.glow`, surfaces opaques.
- Focus : contour violet 2 px.
- Composants : `Button` 7 variantes, `Card` 6 sous-composants, `Badge` 5 variantes, `Dialog` Radix, `Tabs`, `Switch`, `Input`, `Textarea`, `Select`, `Skeleton`.
- Animations CSS : `fade-up`, `shimmer`, `float`, `pulse-ring` ; `Reveal` via framer-motion.
- `prefers-reduced-motion` respecté.
- Breakpoints Tailwind par défaut : 640, 768, 1024, 1280, 1536.
- RTL : classes logiques `start/end/ps/pe/border-e`.

Détail complet : [`project/09-design-system.md`](project/09-design-system.md).

---

## 11. Navigation

- Header public : Features, Templates, How it works, Security, Docs, OAuth/Dashboard.
- Sidebar dashboard : Workspace (Overview, Profile Audit, My Skins, Skin Editor, Theme Studio, README Builder, Widgets, Templates, Marketplace, Integration, Deployments, Settings) + Developer Tools (Project Health).
- Topbar : Workspace / username, badge GitHub, langue, sync, menu utilisateur.
- Footer : Produit, Ressources, Communauté, Légal, soutien conditionnel, retour en haut.
- Pas de composant breadcrumb générique.
- Onglets : Theme Studio Library/Community ; éditeur Identity/Theme/Header/Widgets/Content ; builder de thème.
- Responsive : tiroir mobile 280 px, sidebar desktop 248 px.

---

## 12. Internationalisation

- 9 locales : `en`, `fr`, `es`, `de`, `it`, `pt`, `ja`, `zh`, `ar` (RTL).
- i18next + react-i18next, catalogues bundlés, aucun réseau.
- Anglais référence et fallback.
- Namespaces : `common`, `nav`, `topbar`, `a11y`, `dashboard`, `settings`, `auth`, `errors`, `notFound`, `footer`, `support`.
- Résolution serveur : cookie `gss_locale` → `Accept-Language` → `en`.
- Changement : i18next immédiat, cookie + `localStorage` `gss.locale`, `<html lang/dir>`, `router.refresh()` sans rechargement.
- Formatage via `Intl` : date, dateTime, number, percent, currency, list, relative.
- Clés typées par augmentation de module ; clé inconnue = erreur TypeScript.
- Aucune route localisée, aucun `hreflang`.
- Pages publiques et messages d’actions en anglais ; écrans authentifiés partiellement traduits.
- Vérification : `npm run i18n:check` ; 196 clés de référence ; parité contrôlée par clé de base (pluriels exclus).

Détail : [`project/11-internationalization.md`](project/11-internationalization.md).

---

## 13. Configuration et exploitation

### Variables (noms uniquement)

Obligatoires : `APP_URL`, `DATABASE_URL`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `AUTH_SECRET`, `TOKEN_ENCRYPTION_KEY`.

Optionnelles : `GITHUB_OAUTH_SCOPES`, `ZAI_API_KEY`, `ZAI_API_BASE`, `ZAI_MODEL`, `NEXT_PUBLIC_GITHUB_REPO_URL`, `NEXT_PUBLIC_GITHUB_SPONSORS_URL`, `NEXT_PUBLIC_BUYMEACOFFEE_URL`, alias `GITHUB_REPO_URL`, `GITHUB_REPOSITORY_URL`, `GITHUB_SPONSORS_URL`, `BUYMEACOFFEE_URL`, `VITE_BUYMEACOFFEE_URL`, `VERCEL_ENV`, `NODE_ENV`.

**Ne jamais afficher ni versionner les valeurs.** `TOKEN_ENCRYPTION_KEY` doit décoder en 32 octets.

### Commandes

```bash
npm install
cp .env.example .env
npm run db:deploy
npm run dev
npm run typecheck
npm test
npm run i18n:check
npm run build
npm start
npm run deploy:check
npm run db:studio
```

### Déploiement

- Vercel, preset Next.js, `npm ci`, `npm run build`, Node 22, branche `main`.
- Aucun `vercel.json`, aucun Dockerfile, aucun workflow CI.
- Schéma appliqué par `npm run db:deploy` (migrations versionnées), jamais par `db push`.
- OAuth callback : `https://<domaine>/api/auth/github/callback`.
- `APP_URL` aligné sur l’hôte canonique ; sitemap et robots prérendus au build.
- Runtime Node obligatoire.
- Rate limiter en mémoire, par instance.
- Domaine réel inconnu : ne pas l’inventer.

Détail : [`project/12-configuration-and-deployment.md`](project/12-configuration-and-deployment.md) et `DEPLOYMENT.md`.

---

## 14. Conventions de développement

### À faire

- Pages serveur minces ; interactivité dans `src/components/`.
- `"use client"` seulement si nécessaire.
- `requireUser()` puis vérification de propriété dans chaque action.
- Validation Zod de toute entrée externe.
- `ActionResult<T>` pour les actions.
- `revalidatePath()` après mutation.
- Tokens Tailwind et primitives existantes.
- Textes d’interface via i18next, dans les 9 catalogues.
- Tests Vitest à côté du module.
- Messages techniques dans `console.error`, messages utilisateur courts.
- Types dérivés de Zod (`z.infer`).
- JSON de thème : compatibilité 1.x, défauts pour tout nouveau champ.

### À éviter

- Store global, CSS-in-JS, SDK GitHub, client Prisma côté client.
- Secret dans `NEXT_PUBLIC_*`.
- Confiance au seul middleware pour l’autorisation.
- Écrasement d’une ressource sans contrôle de propriété.
- Traduction par concaténation.
- Modification du client Prisma généré.
- Modification du schéma sans migration versionnée commitée.
- Toute affirmation de succès sans `typecheck`/tests pertinents.

### Definition of done

```bash
npm run typecheck
npm test
npm run i18n:check   # si clés modifiées
npm run build        # si route/config modifiée
```

---

## 15. Points factuels à ne pas confondre

| Sujet | Réalité du code |
| --- | --- |
| Nombre de thèmes | 101 dans `BUILTIN_THEMES`, dont 50 thèmes 3D ; la landing affiche le compteur dynamique |
| SDK GitHub | `fetch` natif, pas `@octokit/rest` |
| Pages GitHub | seule la démo `site/` d’un thème est exportable ; la plateforme n’est pas statique |
| Migrations | `prisma/migrations` (`0_init`, `1_indexes`) ; `db:deploy` |
| i18n | 9 langues, mais pages publiques et messages d’action en anglais |
| Rôles | aucun modèle de rôle ni admin |
| Paiement | aucun |
| Upload d’images | aucun stockage objet ; uniquement des URLs |
| Recherche | marketplace et thèmes uniquement ; pas de recherche globale |
| Pagination | limites fixes, pas de pages numérotées |
| Webhooks / cron | absents |
| Rate limit | mémoire locale, non distribué |

---

## 16. Où intervenir selon la tâche

| Tâche | Fichiers de départ |
| --- | --- |
| Modifier le rendu README | `src/lib/skin/render.ts`, `schema.ts`, tests `render.test.ts` |
| Ajouter un widget | `src/lib/skin/schema.ts`, `catalog.ts`, `render.ts`, `widgets/page.tsx`, `widget-toggle.tsx` |
| Ajouter un modèle de skin | `src/lib/skin/templates.ts` |
| Modifier le format de thème | `src/lib/themes/schema.ts`, `compat.ts`, `public/theme.schema.json`, `THEME_FORMAT.md`, `builtin.ts` |
| Ajouter une composition | `src/lib/themes/catalog.ts`, `layout.ts`, `site.ts`, `site.test.ts` |
| Modifier les animations | `src/lib/themes/catalog.ts`, `animations.ts`, `animations.test.ts` |
| Modifier le builder de thème | `src/components/themes/theme-builder.tsx`, `src/server/actions/themes.ts` |
| Modifier la publication | `src/server/actions/deploy.ts`, `src/lib/github.ts`, `apply-to-github.tsx` |
| Modifier l’audit | `src/lib/audit/*`, `src/server/actions/audit.ts`, `profile-audit.tsx` |
| Modifier la santé | `src/lib/health/*`, `src/server/actions/health.ts`, `project-health.tsx` |
| Ajouter une page dashboard | `src/app/dashboard/...`, `sidebar.tsx`, catalogues i18n |
| Ajouter une langue | `src/i18n/locales/<code>.json`, `resources.ts`, `config.ts` |
| Changer le design | `tailwind.config.ts`, `globals.css`, `src/components/ui/*` |
| Ajouter une variable | `src/lib/env.ts` ou `site-links.ts`, `scripts/check-deploy.mjs`, docs |

---

## 17. Prompt de reprise pour un agent

> Tu travailles sur **GitSkin / GitHub Skin Studio**, application Next.js 15 + React 19 + TypeScript strict + Prisma 7/PostgreSQL. Lis d’abord `docs/MASTER_PROMPT_GLOBAL.md`, puis les documents `docs/project/` correspondant à ta tâche. Respecte la séparation **Skin (contenu) / Theme (présentation)** : `renderReadme(SkinConfig)` produit le README, `ThemeDocument` ne contient que la présentation, et `applyThemeToSkinConfig()` ne doit jamais écraser les textes, sections, widgets ou réseaux. Toute entrée externe passe par Zod. Toute action privée appelle `requireUser()` et vérifie la propriété. Les mutations utilisent `revalidatePath()`. Les jetons GitHub restent chiffrés côté serveur et ne doivent jamais atteindre le client. Les textes d’interface passent par i18next dans les 9 catalogues. Les styles utilisent Tailwind, les tokens et les primitives existantes. Ne modifie pas `src/generated/prisma`. Toute évolution du schéma passe par une migration versionnée (`npm run db:migrate`) commitée avec le schéma. Vérifie avec `npm run typecheck`, `npm test`, et `npm run build` si une route ou la configuration change.

---

## 18. Index de la documentation détaillée

| Document | Contenu |
| --- | --- |
| [`project/01-overview.md`](project/01-overview.md) | identité, objectif, concept, public, cas d’usage, chiffres |
| [`project/02-tech-stack.md`](project/02-tech-stack.md) | technologies, versions, rôles, dépendances |
| [`project/03-architecture.md`](project/03-architecture.md) | couches, arborescence, flux, frontières |
| [`project/04-pages-and-routes.md`](project/04-pages-and-routes.md) | toutes les pages, données, interactions, SEO |
| [`project/05-components.md`](project/05-components.md) | composants, props, états, usages |
| [`project/06-features-and-business-logic.md`](project/06-features-and-business-logic.md) | 18 fonctionnalités et leurs flux |
| [`project/07-database.md`](project/07-database.md) | 14 modèles, champs, relations, index, requêtes |
| [`project/08-api-and-services.md`](project/08-api-and-services.md) | endpoints, actions, services tiers |
| [`project/09-design-system.md`](project/09-design-system.md) | couleurs, typographie, composants, responsive, animations |
| [`project/10-navigation-and-user-flows.md`](project/10-navigation-and-user-flows.md) | menus, routes protégées, parcours |
| [`project/11-internationalization.md`](project/11-internationalization.md) | 9 langues, clés, RTL, formatage, ajout de langue |
| [`project/12-configuration-and-deployment.md`](project/12-configuration-and-deployment.md) | env, scripts, Vercel, OAuth, base, production |
| [`project/13-development-guidelines.md`](project/13-development-guidelines.md) | conventions et guide d’extension |

---

*Document de référence généré par reverse engineering du code existant. Aucun fichier source n’a été modifié. Les valeurs de secrets ne sont pas documentées.*
