# 02 — Stack technique complète

## Vue synthétique

| Couche | Technologie | Version déclarée | Rôle réel dans GitSkin |
| --- | --- | --- | --- |
| Framework | Next.js | `15.5.29` | App Router, rendu serveur, routes API, Server Actions, metadata, sitemap, robots, manifest |
| UI | React / React DOM | `19.3.1` | Composants clients et serveur |
| Langage | TypeScript | `^5.9.2` | Typage strict de tout le code applicatif |
| Styles | Tailwind CSS | `3.4.19` | Design system par tokens utilitaires, dark mode par classe |
| Post-traitement CSS | PostCSS + Autoprefixer | `^8.5.6` / `^10.4.21` | Pipeline Tailwind |
| Composants headless | Radix UI | dialog `^1.1.15`, dropdown `^2.1.16`, label `^2.1.8`, slot `^1.2.4`, switch `^1.2.6`, tabs `^1.1.13` | Dialog, menus, switch, onglets, composition `asChild` |
| Variantes de classes | `class-variance-authority` | `^0.7.1` | Variantes `Button`, `Badge` |
| Fusion de classes | `clsx` + `tailwind-merge` | `^2.1.1` / `^3.7.3` | Utilitaire `cn()` |
| Icônes | `lucide-react` | `^1.87.0` | Icônes de toute l’interface |
| Animations UI | `framer-motion` | `^12.43.0` | Uniquement `Reveal` sur la landing |
| Notifications | `sonner` | `^2.0.7` | Toasts de l’éditeur, des thèmes et des actions |
| ORM | Prisma Client + CLI | `^7.10.1` | Persistance PostgreSQL, client généré dans `src/generated/prisma` |
| Adaptateur base | `@prisma/adapter-pg` + `pg` | `^7.10.1` / `^8.23.1` | Connexion PostgreSQL côté runtime |
| Validation | Zod | `^3.25.76` | Validation de toutes les entrées, schémas Skin et Theme |
| Auth | GitHub OAuth 2.0 Authorization Code + PKCE | API GitHub | Pas de bibliothèque d’auth tierce |
| Chiffrement | `node:crypto` | natif Node 22 | AES-256-GCM des jetons, SHA-256, aléa, comparaison constante |
| i18n | `i18next` + `react-i18next` | `^27.2.11` / `^18.0.3` | 9 langues, clés typées, repli anglais |
| Markdown rendu | `react-markdown` + `remark-gfm` + `rehype-raw` + `rehype-sanitize` | `^10.1.0` / `^4.0.1` / `^7.0.0` / `^6.0.0` | Aperçu Markdown, sanitization HTML |
| Archives | `jszip` | `^3.10.2` | Import/export ZIP de thèmes |
| Tests | Vitest | `^3.2.7` | Tests unitaires Node de la logique métier |
| Runtime | Node.js | `22.x` (`engines`) | Runtime obligatoire (Prisma, crypto, routes OAuth) |
| Déploiement | Vercel | service externe | Cible documentée dans `DEPLOYMENT.md` ; aucun `vercel.json` |

## Framework principal : Next.js 15 App Router

Le projet utilise exclusivement le répertoire `src/app` :

- **pages serveur** par défaut (`async function Page()`), avec `requireUser()` pour les écrans privés ;
- **composants clients** uniquement lorsque l’interactivité l’exige (`"use client"` dans les éditeurs, dialogues, sélecteurs de langue, cartes de la landing) ;
- **Server Actions** dans `src/server/actions/` pour les mutations ;
- **route handlers** dans `src/app/api/` pour l’OAuth, l’IA et l’export de thème ;
- **metadata dynamique** via `generateMetadata()` sur les pages dépendant de la langue ou de la base ;
- **routes techniques** : `robots.ts`, `sitemap.ts`, `manifest.ts`, `not-found.tsx`.

Options notables de `next.config.ts` :

| Option | Effet |
| --- | --- |
| `htmlLimitedBots: /.*/` | Force les métadonnées dans `<head>` pour tous les robots |
| `poweredByHeader: false` | Supprime l’en-tête `X-Powered-By` |
| `outputFileTracingRoot` | Racine de tracing fixée au projet |
| `reactStrictMode: true` | Mode strict React |
| `images.formats` | AVIF puis WebP |
| `images.remotePatterns` | Avatars GitHub et services de badges README autorisés |
| `headers()` | CSP en production, HSTS, `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, cache branding, `X-Robots-Tag` sur dashboard/API |

## React 19

- Composants fonctionnels uniquement, aucun composant de classe.
- Props typées inline ou via `type` local.
- `useState`, `useEffect`, `useMemo`, `useCallback`, `useTransition`, `useRef` selon les besoins.
- `cache()` de React est utilisé dans `getCurrentUser()` pour mémoïser la session pendant une requête.
- Aucun store global (Redux, Zustand, Jotai) : l’état reste local aux composants, la persistance passe par les Server Actions et PostgreSQL.
- Aucune bibliothèque de formulaires (React Hook Form, Formik) : les formulaires sont contrôlés ou natifs, avec validation Zod côté serveur.

## TypeScript

`tsconfig.json` active :

```json
{
  "strict": true,
  "noUncheckedIndexedAccess": true,
  "noEmit": true,
  "moduleResolution": "bundler",
  "paths": { "@/*": ["./src/*"] }
}
```

Conséquences visibles dans le code :

- assertions non nulles (`!`) rares et justifiées (ex. `README_STYLES[0]!`) ;
- retours explicites `ActionResult<T>` pour les Server Actions ;
- types dérivés des schémas Zod (`z.infer`) pour `SkinConfig` et `ThemeDocument` ;
- augmentation de module i18next (`src/i18n/i18next.d.ts`) pour typer les clés de traduction.

## Styles et design system

- Tailwind CSS avec `darkMode: "class"` et palette étendue dans `tailwind.config.ts`.
- Tokens exposés comme classes : `bg-background`, `bg-card`, `text-muted`, `border-border`, `text-accent`.
- Composants de classe réutilisables dans `src/app/globals.css` : `.container-page`, `.panel`, `.grid-bg`, `.glow`, `.skeleton`, `.card-hover`, `.input-base`.
- Rendu Markdown GitHub recréé par `.markdown-body`, avec variante scopée `.theme-scope` pour les aperçus de thèmes.
- Police : Inter via `next/font/google`, variable `--font-inter`.
- Pas de CSS-in-JS, pas de styled-components, pas de bibliothèque de thème runtime.

## Gestion des états

| Type d’état | Mécanisme |
| --- | --- |
| État local d’édition | `useState` dans les composants clients |
| État « sale » / sauvegarde | comparaison de snapshots JSON (`JSON.stringify`) |
| Undo/redo des thèmes | piles `past` / `future` dans `ThemeBuilder` |
| Brouillons locaux | `localStorage` pour les thèmes non enregistrés |
| Session | cookie httpOnly `gss_session` + table `Session` |
| Langue | cookie `gss_locale` + `localStorage` `gss.locale` + contexte React |
| Données serveur | lecture Prisma directe dans les pages et Server Actions, puis `revalidatePath()` |

## Routage

- App Router par système de fichiers.
- Routes dynamiques : `/s/[slug]`, `/theme/[slug]`, `/dashboard/editor/[id]`, `/dashboard/themes/[id]`, `/api/themes/[id]/export`.
- Protection : `src/middleware.ts` redirige `/dashboard/:path*` vers `/login?next=...` en l’absence de cookie de session valide ; chaque page et action refait un contrôle serveur.
- Redirections sûres : `safeNextPath()` dans `src/lib/redirects.ts`.

## Authentification

Flux maison, sans Auth.js :

1. `GET /api/auth/github` génère `state` (16 octets hex) et un `code_verifier` (32 octets base64url), calcule le `code_challenge` S256 et pose trois cookies httpOnly de 10 minutes.
2. Redirection vers GitHub avec les scopes `GITHUB_OAUTH_SCOPES` (défaut `read:user user:email public_repo`).
3. `GET /api/auth/github/callback` vérifie le state en temps constant, échange le code, lit le profil, upsert `User`, chiffre le jeton dans `GitHubConnection`, crée une `Session` de 30 jours.
4. Le cookie `gss_session` ne contient qu’un jeton opaque de 32 octets base64url.

## Base de données

- PostgreSQL uniquement (`provider = "postgresql"`).
- Prisma 7 : l’URL CLI vit dans `prisma.config.ts`, le runtime passe par `PrismaPg`.
- Client généré dans `src/generated/prisma` (non versionné).
- Migrations versionnées dans `prisma/migrations` ; une base vierge est construite par `npm run db:deploy`.
- 14 modèles, détaillés dans `07-database.md`.

## API et services externes

| Service | Usage | Fichier |
| --- | --- | --- |
| API GitHub REST | profil, dépôts, README, commits, contenus, création de dépôt, PR | `src/lib/github.ts`, `src/lib/audit/fetch.ts`, `src/lib/health/fetch.ts`, `src/lib/health/fixes.ts` |
| OSV.dev | vulnérabilités des dépendances npm | `src/lib/health/osv.ts` |
| Z.ai (compatible OpenAI) | génération de README | `src/lib/ai.ts` |
| github-readme-stats | carte stats et langages | `src/lib/skin/render.ts` |
| streak-stats | série de contributions | `src/lib/skin/render.ts` |
| github-profile-trophy | trophées | `src/lib/skin/render.ts` |
| github-readme-activity-graph | graphe d’activité | `src/lib/skin/render.ts` |
| readme-typing-svg | animation de texte | `src/lib/skin/render.ts` |
| capsule-render | bannière dégradée | `src/lib/skin/render.ts` |
| shields.io | badges technologies et sociaux | `src/lib/skin/render.ts` |
| komarev | compteur de vues | `src/lib/skin/render.ts` |

## Stockage

Aucun stockage objet (S3, R2, Blob). Les données persistantes sont :

- PostgreSQL pour utilisateurs, connexions, sessions, skins, versions, déploiements, thèmes, likes, notes, audits, snapshots ;
- fichiers publics statiques dans `public/` (branding, favicon, `theme.schema.json`) ;
- `localStorage` navigateur pour la langue et les brouillons de thème.

## Hébergement et déploiement

- Cible documentée : Vercel, preset Next.js, Node 22, commande `npm ci` puis `npm run build`.
- Aucun `vercel.json`, aucun workflow GitHub Actions dans le dépôt.
- `scripts/check-deploy.mjs` vérifie `APP_URL`, `DATABASE_URL`, les secrets, les scopes OAuth et les variables publiques sans imprimer leurs valeurs.
- `scripts/check-i18n.mjs` vérifie la parité des traductions et écrit `i18n-report.json`.

## Outils de développement

| Outil | Commande | Rôle |
| --- | --- | --- |
| Next dev | `npm run dev` | serveur local |
| Build | `npm run build` | `prisma generate && next build` |
| Start | `npm run start` | serveur de production |
| Typecheck | `npm run typecheck` | `prisma generate && tsc --noEmit` |
| Tests | `npm test` | `vitest run`, environnement Node |
| i18n | `npm run i18n:check` | contrôle des catalogues |
| Déploiement | `npm run deploy:check` | préflight Vercel |
| Base | `npm run db:migrate`, `npm run db:deploy`, `npm run db:studio` | migrations, application du schéma, exploration |

## Comment les technologies collaborent

```mermaid
flowchart TB
  UI[React 19 + Tailwind + Radix] --> Pages[Next.js App Router]
  Pages --> Actions[Server Actions + Zod]
  Pages --> API[Route handlers OAuth / IA / export]
  Actions --> Prisma[Prisma 7]
  Prisma --> PG[(PostgreSQL)]
  Actions --> GH[API GitHub REST]
  API --> GH
  Actions --> Renderer[Renderers Skin / Theme]
  Renderer --> Markdown[README Markdown]
  Renderer --> Static[Site statique sans JS]
  UI --> I18n[i18next + Intl]
  UI --> Services[Services d'images README]
```

## Dépendances non utilisées ou à usage marginal

- `framer-motion` n’est importé que par `src/components/reveal.tsx`.
- `@radix-ui/react-dropdown-menu` est déclaré dans `package.json` mais n’est importé par aucun fichier de `src` ; le menu utilisateur du topbar repose sur un `<details>` natif.
- Aucun `@octokit/rest` : les appels GitHub sont faits avec `fetch` natif dans `src/lib/github.ts`, alors que le README mentionne des appels « `@octokit/rest`-compatible ».
