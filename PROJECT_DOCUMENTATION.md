# PROJECT_DOCUMENTATION — GitSkin / GitHub Skin Studio

> Documentation de reverse engineering du projet tel qu'il est **réellement implémenté**.
> Aucune fonctionnalité n'a été ajoutée, aucun fichier source n'a été modifié : ce document
> est le seul livrable.
>
> Dernière passe d'analyse : 2026-12-07. Tous les chemins sont relatifs à la racine du dépôt.

## Mise à jour fonctionnelle — 2026-12-07

Cette passe décrit l'état après les chantiers M1→M5 et les ajouts « profile builder », « design tokens » et « aperçu tablette ». Elle complète les sections détaillées ci-dessous.

### Ce que fait le site, domaine par domaine

| Domaine | Fonctions réelles |
| --- | --- |
| **Public** | Landing marketing + démo live, `/docs` (9 langues), pages de thème `/theme/[slug]`, skins publics `/s/[slug]`, login GitHub, footer/legal (pas de `/privacy` ni `/terms`) |
| **Authentification** | OAuth GitHub (state + PKCE + rate limit), token chiffré au repos (`TOKEN_ENCRYPTION_KEY`), cookie de session httpOnly, déconnexion |
| **Dashboard** | Hub, skins, éditeur de skin, thèmes (bibliothèque, builder, mixer, import), marketplace, déploiements, audit de profil, santé de dépôt, widgets, réglages, intégration GitHub |
| **Éditeur de skin** | Identité, thème, header, widgets, contenu ; README rendu en direct ; **profile builder** (blocs typés ordonnés, drag & drop, hide/show, duplicate), undo/redo, autosave, export `.md` ; publication GitHub avec diff + confirmation |
| **Publication GitHub** | Lecture du README distant, diff, `expectedSha`, sauvegarde de version, création de dépôt optionnelle, rollback ; commit **direct** sur la branche par défaut (pas de PR) |
| **Thèmes** | Bibliothèque, builder (couleurs, typo, composants, layout, animations, undo/redo, versions, comparaison A/B), mixer pondéré, import JSON/URL (anti-SSRF), export JSON/ZIP + mini-site GitHub Pages, tokens de design versionnés (`format=tokens`) |
| **Marketplace** | Skins publics (recherche, tri récent/populaire/installs, like, install) ; thèmes communautaires (like, note 1–5, install) ; pages détail ; aucune pagination, pas de commentaires/collections/signalements |
| **Audits** | Audit de profil (score + recommandations + snapshots/restauration), audit de santé de dépôt (scan du code : sécurité, CI, licences, deps, perf, SEO ; correctifs proposés/application, export Markdown) |
| **Qualité / exploitation** | `/api/health`, cron de purge (sessions + audits > 90 j) protégé par `CRON_SECRET`, logs JSON, Sentry optionnel, frontières d'erreur localisées, CSP par nonce en production |
| **Sécurité contenu** | Import de thème validé (https, taille, anti-SSRF, `<script>`/`javascript:` refusés), aperçu en iframe `sandbox=""`, CSP de site de thème `default-src 'none'` |

### Formats et contrats stables

- **`ThemeDocument`** (JSON, `schemaVersion` 1.1) : identité d'un thème ; exporté en JSON et ZIP (`theme.json` + `index.html` + `styles.css`).
- **Design tokens** (`gitskin.design-tokens`, `version: 1`) : projection stable du thème (`src/lib/themes/tokens.ts`), exportable via `/api/themes/{id}/export?format=tokens`, consommable sans connaître le format du thème.
- **`SkinConfig`** (`version: 2`) : contenu du profil ; `layout[]` = blocs typés (`header`, `about`, `tech`, `skills`, `repos`, `grid`, `widgets`, `socials`, `badges`, `banner`, `divider`, `text`, `markdown`, `visitors`, `footer`). Un skin sans `layout` est rendu dans l'ordre historique.
- **`SkinVersion` / `ThemeVersion`** : snapshots JSON restaurables (historique des publications et des compositions).

### Limites connues (à ne pas présenter comme livrées)

- Sessions non hachées, `AUTH_SECRET` inutilisé, rate limit en mémoire (M6/M7).
- Pas de modération, pas de pages légales, pas d'export/suppression RGPD (M8/M9).
- Marketplace sans pagination, profils créateurs, commentaires, collections ni signalements.
- Commit GitHub direct : pas de branche/PR, pas d'API Pages.
- Pas de scène 3D/WebGL : les « univers 3D » sont du CSS généré.
- Aucun test E2E exécuté localement (PostgreSQL absent) : preuve portée par la CI.

---

Statuts utilisés dans ce document :

| Statut | Signification |
| --- | --- |
| **CONFIRMÉ** | Observé directement dans le code ou vérifié par exécution. |
| **DÉDUIT** | Déduction technique argumentée à partir du code. |
| **PARTIEL** | Information incomplète ou implémentation partielle. |
| **NON VÉRIFIÉ** | Nécessite un accès externe, un déploiement ou une exécution non réalisée. |
| **NON TROUVÉ** | Aucune implémentation identifiée. |

---

## Table des matières

- [SECTION 01 — Identité du projet](#section-01--identité-du-projet)
- [SECTION 02 — Stack technique](#section-02--stack-technique)
- [SECTION 03 — Arborescence complète](#section-03--arborescence-complète)
- [SECTION 04 — Architecture générale](#section-04--architecture-générale)
- [SECTION 05 — Pages, routes et navigation](#section-05--pages-routes-et-navigation)
- [SECTION 06 — Fonctionnalités du projet](#section-06--fonctionnalités-du-projet)
- [SECTION 07 — Composants et interface utilisateur](#section-07--composants-et-interface-utilisateur)
- [SECTION 08 — Backend et services](#section-08--backend-et-services)
- [SECTION 09 — API et intégrations externes](#section-09--api-et-intégrations-externes)
- [SECTION 10 — Base de données et modèle de données](#section-10--base-de-données-et-modèle-de-données)
- [SECTION 11 — Authentification et autorisations](#section-11--authentification-et-autorisations)
- [SECTION 12 — Infrastructure et environnements](#section-12--infrastructure-et-environnements)
- [SECTION 13 — Configuration et variables d'environnement](#section-13--configuration-et-variables-denvironnement)
- [SECTION 14 — Processus et flux de données](#section-14--processus-et-flux-de-données)
- [SECTION 15 — Internationalisation et accessibilité](#section-15--internationalisation-et-accessibilité)
- [SECTION 16 — SEO et performance](#section-16--seo-et-performance)
- [SECTION 17 — Tests et qualité](#section-17--tests-et-qualité)
- [SECTION 18 — Scripts et commandes](#section-18--scripts-et-commandes)
- [SECTION 19 — Cartographie des dépendances](#section-19--cartographie-des-dépendances)
- [SECTION 20 — Documentation des liens et ressources](#section-20--documentation-des-liens-et-ressources)
- [SECTION 21 — Démarrage et exploitation du projet](#section-21--démarrage-et-exploitation-du-projet)
- [SECTION 22 — Glossaire technique et métier](#section-22--glossaire-technique-et-métier)
- [SECTION 23 — Synthèse globale](#section-23--synthèse-globale)
- [ANNEXE — Incohérences et points d'attention](#annexe--incohérences-et-points-dattention)

---

## SECTION 01 — Identité du projet

### Identité déclarée

| Élément | Valeur | Source |
| --- | --- | --- |
| Nom du paquet | `github-skin-studio` | [package.json](package.json) |
| Nom de marque affiché | **GitSkin** (`SITE_NAME`), nom court PWA « GitSkin » | [src/lib/seo.ts](src/lib/seo.ts), [src/app/manifest.ts](src/app/manifest.ts) |
| Titre du dépôt | « GitHub Skin Studio » | [README.md](README.md), [src/app/layout.tsx](src/app/layout.tsx) |
| Version | `0.1.0` | [package.json](package.json) |
| Licence | MIT (`license: "MIT"`, fichier [LICENSE](LICENSE)) | [package.json](package.json) |
| Visibilité npm | `private: true` (non publié) | [package.json](package.json) |
| Runtime Node exigé | `22.x` (`engines.node`) | [package.json](package.json) |
| Node présent dans l'environnement d'analyse | `v22.22.0`, npm `10.9.4` | exécution locale (CONFIRMÉ) |

### Description générale

Application web **full-stack** (SaaS open source) qui permet de concevoir, prévisualiser et
publier un `README.md` de profil GitHub, et plus largement de gérer un « studio » de thèmes
visuels pour profils GitHub.

Le produit combine cinq domaines :

1. **Éditeur de skin** — un modèle de contenu (`SkinConfig`) décrit l'identité, la palette, le
   header, les widgets, la stack technique, les sections libres et le Markdown additionnel ;
   un renderer déterministe produit le `README.md` final ([src/lib/skin/render.ts](src/lib/skin/render.ts)).
2. **Publication GitHub** — OAuth 2.0 Authorization Code + PKCE, jeton chiffré AES-256-GCM en
   base, écriture via l'API REST Contents sur le dépôt spécial `<username>/<username>`,
   avec aperçu du diff, confirmation explicite, détection de conflit par blob SHA et sauvegarde
   de l'ancien README.
3. **Theme Studio** — un format de thème JSON versionné (`schemaVersion` `1.1.0`), 101 thèmes
   intégrés, builder visuel + éditeur JSON, mixeur de thèmes, import/export (JSON, ZIP, URL,
   dépôt GitHub), génération d'un mini-site statique GitHub Pages sans JavaScript.
4. **Outils d'audit** — *GitHub Profile Audit* (score sur 10 catégories pondérées, génération de
   README dans 5 styles, snapshots restaurables) et *Project Health* (scan de dépôt : secrets,
   dépendances OSV, qualité, performance, accessibilité, SEO, hygiène, avec propositions de
   correctifs sur une branche et ouverture de pull request).
5. **Marketplace communautaire** — skins publics (`/s/<slug>`) et thèmes publics
   (`/theme/<slug>`) avec likes, notes, installs et téléchargements.

### Objectif principal

Permettre à un développeur de transformer son profil GitHub en une vitrine soignée **sans écrire
de Markdown à la main** : édition visuelle, aperçu fidèle, publication en un clic contrôlé, et
réutilisation/partage de thèmes.

### Type de logiciel

- Application web **monolithe Next.js** (App Router), rendu serveur + Server Actions.
- Pas d'application mobile, pas de CLI produit, pas de SDK publié.
- Le dossier `audit/` et `docs/` contiennent de la documentation et des rapports, pas du code
  exécutable.

### Domaine fonctionnel

Personal branding développeur / génération de contenu GitHub / marketplace de thèmes /
outillage qualité de dépôt.

### Langages et frameworks

| Langage | Usage | Fichiers représentatifs |
| --- | --- | --- |
| TypeScript (strict) | 100 % du code applicatif (`.ts`, `.tsx`) | `src/**` |
| JSX/TSX | UI React 19 | `src/app/**/*.tsx`, `src/components/**/*.tsx` |
| CSS (Tailwind + CSS custom) | Styles globaux, variables de thème, aperçu Markdown | [src/app/globals.css](src/app/globals.css), [tailwind.config.ts](tailwind.config.ts) |
| JavaScript ESM (`.mjs`) | Scripts de vérification | [scripts/check-i18n.mjs](scripts/check-i18n.mjs), [scripts/check-deploy.mjs](scripts/check-deploy.mjs) |
| JSON | Catalogues de traduction, export de thème, JSON Schema public | `src/i18n/locales/*.json`, [public/theme.schema.json](public/theme.schema.json) |
| Prisma Schema Language | Modèle de données | [prisma/schema.prisma](prisma/schema.prisma) |

Framework principal : **Next.js 15.5.29 (App Router)** avec **React 19.3.1**. Aucun framework
backend séparé (pas d'Express/Fastify/Nest) : le backend est constitué des Route Handlers
(`src/app/api/**`) et des Server Actions (`src/server/actions/**`).

### Bibliothèques principales

Voir la [SECTION 02](#section-02--stack-technique) pour l'inventaire complet et les versions
résolues dans `package-lock.json`.

### Gestionnaire de paquets

**npm** — présence de [package-lock.json](package-lock.json) (lockfileVersion moderne), scripts
`npm run …`, `postinstall: prisma generate`. Aucun `pnpm-lock.yaml`, `yarn.lock` ou `bun.lockb`
(NON TROUVÉ).

### Commandes disponibles

| Commande | Rôle déclaré | Implémentation |
| --- | --- | --- |
| `npm run dev` | Serveur de développement | `next dev` |
| `npm run build` | Build de production | `prisma generate && next build` |
| `npm run start` | Serveur de production | `next start` |
| `npm run typecheck` | Vérification TypeScript | `prisma generate && tsc --noEmit` |
| `npm test` | Tests unitaires | `vitest run` |
| `npm run i18n:check` | Couverture des traductions | `node scripts/check-i18n.mjs` |
| `npm run deploy:check` | Contrôle de pré-déploiement | `node scripts/check-deploy.mjs` |
| `npm run postinstall` | Génération du client Prisma | `prisma generate` |
| `npm run db:migrate` | Migration de développement | `prisma migrate dev` |
| `npm run db:deploy` | Application des migrations | `prisma migrate deploy` |
| `npm run db:studio` | Explorateur de base | `prisma studio` |

Détail complet : [SECTION 18](#section-18--scripts-et-commandes).

### Environnements supportés

- **Local** : `next dev`, PostgreSQL local, OAuth callback `http://localhost:3000/api/auth/github/callback`.
- **Production** : Node 22 + PostgreSQL managé ; configuration Vercel documentée
  ([DEPLOYMENT.md](DEPLOYMENT.md), [vercel.json](vercel.json)).
- **Preview Vercel** : `VERCEL_ENV === "preview"` est explicitement géré (en-tête `X-Robots-Tag`
  global et `robots.txt` en `Disallow: /`).
- **Staging** : NON TROUVÉ (aucun fichier de configuration dédié).

### Plateformes cibles

Navigateur web (desktop et mobile, responsive, `dir="rtl"` supporté pour l'arabe) ;
serveur Node 22 (ou runtime serverless compatible Next.js) ; GitHub comme plateforme tierce.

### État apparent du projet

| Constat | Statut |
| --- | --- |
| Dépôt Git avec 236 fichiers suivis, 4 commits (main) | CONFIRMÉ |
| `src/generated/prisma/` présent localement mais **ignoré par Git** (généré) | CONFIRMÉ |
| Tests : `npm test` → **22 fichiers, 134 tests, tous réussis** (exécuté le 2026-12-07) | CONFIRMÉ |
| Migrations Prisma versionnées (`prisma/migrations/0_init` baseline + `1_indexes`) → schéma appliqué par `db:deploy` | CONFIRMÉ |
| Aucun Dockerfile, `docker-compose*`, `.github/workflows` → pas de CI/CD versionnée | CONFIRMÉ |
| `vercel.json` minimal (`framework: "nextjs"`) | CONFIRMÉ |
| Documentation racine abondante (`README.md`, `ARCHITECTURE.md`, `DEPLOYMENT.md`, `THEME_FORMAT.md`, `I18N.md`, `PROFILE_AUDIT.md`, `PROJECT_HEALTH.md`) + `docs/project/*` (13 fichiers) + `audit/*` (11 rapports) | CONFIRMÉ |
| Dette fonctionnelle visible : `AUTH_SECRET` exigé mais jamais consommé par le code (voir [ANNEXE](#annexe--incohérences-et-points-dattention)) | CONFIRMÉ |

### Résumé technique global

Le projet est une application Next.js unique qui assume à la fois le rôle de frontend et de
backend. Les Server Actions constituent la couche « services applicatifs » (validation Zod +
contrôle de propriété + accès Prisma + appels GitHub). La logique métier réutilisable est
isolée dans `src/lib/` en modules sans dépendance à React ni à Prisma (`src/lib/themes`,
`src/lib/skin`, `src/lib/audit`, `src/lib/health`). La persistance est un PostgreSQL unique
modélisé par Prisma 7 avec l'adaptateur `@prisma/adapter-pg`. L'unique dépendance d'IA est un
endpoint compatible OpenAI (Z.ai par défaut), activé seulement si `ZAI_API_KEY` est présent.

---

## SECTION 02 — Stack technique

### Inventaire détaillé

| Technologie | Version détectée | Catégorie | Utilisation dans le projet | Fichiers concernés | Dépendances associées |
| --- | --- | --- | --- | --- | --- |
| Next.js | 15.5.29 | Framework full-stack / Routing | App Router, Server Components, Route Handlers, Server Actions, metadata, headers | [next.config.ts](next.config.ts), `src/app/**` | react, react-dom |
| React | 19.3.1 | Frontend | Composants client et serveur | `src/components/**` | react-dom |
| React DOM | 19.3.1 | Frontend | Rendu | [src/app/layout.tsx](src/app/layout.tsx) | — |
| TypeScript | 5.9.3 (déclaré `^5.9.2`) | Langage | Typage strict (`strict`, `noUncheckedIndexedAccess`) | [tsconfig.json](tsconfig.json) | — |
| Tailwind CSS | 3.4.19 | UI / Design System | Classes utilitaires, palette custom, animations keyframes | [tailwind.config.ts](tailwind.config.ts), [src/app/globals.css](src/app/globals.css) | postcss, autoprefixer |
| PostCSS | 8.5.6 | Outil de build CSS | Pipeline Tailwind | [postcss.config.mjs](postcss.config.mjs) | autoprefixer |
| Autoprefixer | 10.4.21 | Outil de build CSS | Préfixes navigateurs | [postcss.config.mjs](postcss.config.mjs) | — |
| Prisma CLI | 7.10.1 | ORM / Base de données | `generate`, `migrate`, `studio` | [prisma/schema.prisma](prisma/schema.prisma), [prisma.config.ts](prisma.config.ts) | — |
| `@prisma/client` | 7.10.1 | ORM | Client généré dans `src/generated/prisma` | [src/lib/db.ts](src/lib/db.ts) | — |
| `@prisma/adapter-pg` | 7.10.1 | Driver PostgreSQL | Adaptateur de connexion (`PrismaPg`) | [src/lib/db.ts](src/lib/db.ts) | pg |
| `pg` | 8.23.1 | Base de données | Driver PostgreSQL sous-jacent | [src/lib/db.ts](src/lib/db.ts) | — |
| PostgreSQL | 14+ (documenté) | Base de données | SGBD unique | [README.md](README.md), [DEPLOYMENT.md](DEPLOYMENT.md) | — |
| Zod | 3.25.76 | Validation | Validation de toutes les entrées mutantes, schémas de contenu et de thème | `src/server/actions/**`, `src/lib/skin/schema.ts`, `src/lib/themes/schema.ts` | — |
| i18next | 27.2.11 | Internationalisation | Moteur de traduction (instances serveur et client) | [src/i18n/create.ts](src/i18n/create.ts) | — |
| react-i18next | 18.0.3 | Internationalisation | `useTranslation`, `I18nextProvider` | [src/i18n/provider.tsx](src/i18n/provider.tsx) | i18next |
| `@radix-ui/react-dialog` | 1.1.15 | UI / Design System | Modales accessibles | [src/components/ui/dialog.tsx](src/components/ui/dialog.tsx) | — |
| `@radix-ui/react-dropdown-menu` | 2.1.16 | UI / Design System | Dépendance déclarée | **NON TROUVÉ** d'import dans `src/` |
| `@radix-ui/react-label` | 2.1.8 | UI | Labels de formulaire | [src/components/ui/label.tsx](src/components/ui/label.tsx) | — |
| `@radix-ui/react-slot` | 1.2.4 | UI | Polymorphisme `asChild` du Button | [src/components/ui/button.tsx](src/components/ui/button.tsx) | — |
| `@radix-ui/react-switch` | 1.2.6 | UI | Interrupteurs | [src/components/ui/switch.tsx](src/components/ui/switch.tsx) | — |
| `@radix-ui/react-tabs` | 1.1.13 | UI | Onglets | [src/components/ui/tabs.tsx](src/components/ui/tabs.tsx) | — |
| `class-variance-authority` | 0.7.1 | UI / Design System | Variantes Button et Badge | [src/components/ui/button.tsx](src/components/ui/button.tsx), [src/components/ui/badge.tsx](src/components/ui/badge.tsx) | — |
| `clsx` + `tailwind-merge` | 2.1.1 / 3.7.3 | UI | Fusion de classes (`cn`) | [src/lib/utils.ts](src/lib/utils.ts) | — |
| `lucide-react` | 1.87.0 | UI / Icônes | Icônes dans toutes les pages | `src/**/*.tsx` | — |
| `framer-motion` | 12.43.0 | UI / Animation | Composant `Reveal` (apparition au scroll) | [src/components/reveal.tsx](src/components/reveal.tsx) | — |
| `sonner` | 2.0.8 | UI / Notifications | Toasts | [src/app/layout.tsx](src/app/layout.tsx) | — |
| `react-markdown` | 10.1.0 | Markdown | Rendu d'aperçu README | [src/components/markdown.tsx](src/components/markdown.tsx) | — |
| `remark-gfm` | 4.0.1 | Markdown | Tableaux, cases à cocher | [src/components/markdown.tsx](src/components/markdown.tsx) | — |
| `rehype-raw` | 7.0.0 | Markdown | Autorise le HTML brut des README | [src/components/markdown.tsx](src/components/markdown.tsx) | — |
| `rehype-sanitize` | 6.0.0 | Sécurité Markdown | Assainit le HTML selon un schéma proche de GitHub | [src/components/markdown.tsx](src/components/markdown.tsx) | — |
| `jszip` | 3.10.2 | Export | Génération des archives ZIP de thème | [src/lib/themes/io.ts](src/lib/themes/io.ts) | — |
| `dotenv` | 16.6.1 | Outillage | Chargement de `.env` pour la CLI Prisma | [prisma.config.ts](prisma.config.ts) | — |
| `@vercel/analytics` | 2.0.1 | Analytics | `Analytics` monté dans le layout racine | [src/app/layout.tsx](src/app/layout.tsx) | — |
| Vitest | 3.2.7 | Tests | Tests unitaires Node | [vitest.config.ts](vitest.config.ts) | — |
| `@types/*` | node 22, react 19, pg | Outillage | Typages | [package.json](package.json) | — |

### Ce qui n'est **pas** utilisé malgré les apparences

| Élément | Constat |
| --- | --- |
| Auth.js / NextAuth | NON TROUVÉ : l'OAuth GitHub est implémenté manuellement ([src/app/api/auth/github/route.ts](src/app/api/auth/github/route.ts), [callback](src/app/api/auth/github/callback/route.ts)). |
| `@octokit/rest` | NON TROUVÉ dans les dépendances : les appels GitHub utilisent `fetch` natif ([src/lib/github.ts](src/lib/github.ts)). Le README parle de « `@octokit/rest`-compatible REST calls », ce qui décrit le protocole, pas un paquet. |
| Base de données secondaire / cache Redis | NON TROUVÉ : rate limiting en mémoire ([src/lib/rate-limit.ts](src/lib/rate-limit.ts)). |
| ORM alternatif (Drizzle, TypeORM) | NON TROUVÉ. |
| Bibliothèque de tests de composants (Testing Library, Playwright) | NON TROUVÉ : seuls des tests unitaires Node existent (voir SECTION 17). |
| Sentry / monitoring applicatif | NON TROUVÉ : seuls `console.info` / `console.error` et Vercel Analytics. |
| `@radix-ui/react-dropdown-menu` | Déclaré mais jamais importé (les menus sont faits avec `<details>`). |

### Répartition par catégorie

| Catégorie | Technologies |
| --- | --- |
| Frontend | React 19, Next.js App Router (Client + Server Components), Tailwind CSS 3, framer-motion, lucide-react, sonner |
| Backend | Next.js Route Handlers, Server Actions, Node `crypto`, `node:dns/promises`, `node:net` |
| Base de données | PostgreSQL, Prisma 7 + adapter-pg |
| Authentification | OAuth 2.0 GitHub maison (Authorization Code + PKCE S256), sessions opaques en base |
| API | API REST GitHub (server-side), endpoint compatible OpenAI pour l'IA, API OSV |
| UI / Design System | Tailwind + primitives Radix + CVA + composants maison (`src/components/ui`) |
| State management | Aucune bibliothèque : `useState`/`useReducer`-like local + Server Actions + `router.refresh()` |
| Routing | Next.js App Router (dossiers `src/app`), middleware Edge |
| Infrastructure | Vercel (déclaré), PostgreSQL managé, aucun conteneur |
| Hébergement | Vercel (`vercel.json`, `DEPLOYMENT.md`) ; domaine personnalisé via `APP_URL` |
| CI/CD | NON TROUVÉ (aucun workflow versionné) |
| Tests | Vitest 3 (environnement `node`), alias `@` → `./src` |
| Monitoring | `@vercel/analytics` (client) + logs console serveur |
| Outils de développement | TypeScript, PostCSS, Autoprefixer, scripts Node ESM, Prisma CLI |

---

## SECTION 03 — Arborescence complète

### Vue d'ensemble (racine)

```text
github-skin-studio/
├── .env                      # secrets locaux — IGNORÉ par Git, jamais lu pour ce rapport
├── .env.example              # modèle de configuration (placeholders uniquement)
├── .gitignore                # ignore .env, .next, node_modules, src/generated/, i18n-report.json
├── .freebuff/                # métadonnées de l'outil de travail (project-id)
├── .next/                    # build Next.js (généré, ignoré)
├── node_modules/             # dépendances (généré, ignoré)
├── ARCHITECTURE.md           # architecture CIBLE (frontend statique + API) + phases de migration
├── DEPLOYMENT.md             # guide Vercel, matrice d'environnement, DNS, checklist
├── I18N.md                   # politique de traduction et couverture
├── LICENSE                   # MIT
├── PROFILE_AUDIT.md          # spécification du module Profile Audit
├── PROJECT_HEALTH.md         # spécification du module Project Health
├── PROJECT_DOCUMENTATION.md  # ← ce document (livrable de reverse engineering)
├── README.md                 # présentation produit + démarrage
├── THEME_FORMAT.md           # spécification du format de thème v1
├── i18n-report.json          # rapport généré par scripts/check-i18n.mjs (ignoré)
├── next.config.ts            # headers, CSP, images distantes, htmlLimitedBots
├── next-env.d.ts             # généré par Next.js
├── package.json / package-lock.json
├── postcss.config.mjs        # tailwind + autoprefixer
├── prisma.config.ts          # config CLI Prisma 7 (schema, migrations, URL)
├── tailwind.config.ts        # palette, typographie, keyframes, animations
├── tsconfig.json             # TS strict, alias @/*
├── tsconfig.tsbuildinfo      # artefact incrémental (ignoré)
├── vercel.json               # { framework: "nextjs" }
├── vitest.config.ts          # environnement node, include src/**/*.test.ts
├── audit/                    # 11 rapports d'audit markdown (accessibilité, sécurité, SEO…)
├── docs/
│   ├── MASTER_PROMPT_GLOBAL.md
│   └── project/              # 13 fiches projet (01-overview … 13-development-guidelines)
├── prisma/
│   └── schema.prisma         # 14 modèles, PostgreSQL, générateur prisma-client
├── public/
│   ├── favicon.ico
│   ├── theme.schema.json     # JSON Schema public du format de thème (servi sur /theme.schema.json)
│   └── branding/             # logos, icônes PWA, og-image.png, sources PNG
├── scripts/
│   ├── check-deploy.mjs      # validation des variables avant déploiement
│   └── check-i18n.mjs        # parité des clés, interpolation, doublons, couverture
└── src/
    ├── middleware.ts
    ├── app/                  # routes, layouts, pages, Route Handlers
    ├── components/           # UI (client et serveur)
    ├── generated/prisma/     # client Prisma généré (ignoré par Git, présent localement)
    ├── i18n/                 # configuration, provider, formatters, catalogues
    ├── lib/                  # domaine et infrastructure
    └── server/actions/       # Server Actions (services applicatifs)
```

### `src/app/` — routes et pages

```text
src/app/
├── layout.tsx                         # layout racine : <html lang/dir>, i18n, JSON-LD, footer, toasts, Analytics
├── globals.css                        # Tailwind layers, .container-page, .panel, .markdown-body, .theme-scope
├── page.tsx                           # landing (hero, démo, templates, features, sécurité, FAQ, CTA)
├── not-found.tsx                      # page 404
├── manifest.ts                        # /manifest.webmanifest
├── robots.ts                          # /robots.txt
├── sitemap.ts                         # /sitemap.xml (revalidate 3600)
├── robots.test.ts / sitemap.test.ts   # tests des deux routes metadata
├── login/page.tsx                     # connexion GitHub + messages d'erreur + alerte de configuration
├── docs/page.tsx                      # documentation produit en 13 sections ancrées
├── s/[slug]/page.tsx                  # page publique d'un skin communautaire
├── theme/[slug]/page.tsx              # page publique d'un thème communautaire
├── api/
│   ├── ai/readme/route.ts             # POST — génération IA de README
│   ├── auth/github/route.ts           # GET — démarrage OAuth + PKCE
│   ├── auth/github/callback/route.ts  # GET — échange du code, session
│   └── themes/[id]/export/route.ts    # GET — export JSON/ZIP (builtin:… ou id)
└── dashboard/
    ├── layout.tsx                     # garde d'authentification + sidebar/topbar + i18n
    ├── loading.tsx                    # squelette chargement
    ├── page.tsx                       # vue d'ensemble
    ├── skins/page.tsx                 # bibliothèque de skins
    ├── templates/page.tsx             # 10 templates
    ├── marketplace/page.tsx           # skins publics (recherche + tri)
    ├── editor/page.tsx                # redirection vers le skin actif
    ├── editor/[id]/page.tsx           # éditeur de skin
    ├── readme-builder/page.tsx        # éditeur Markdown + snippets + IA
    ├── widgets/page.tsx               # activation des widgets du skin actif
    ├── deployments/page.tsx           # journal de publication + versions
    ├── integration/page.tsx           # état de la connexion GitHub
    ├── settings/page.tsx              # compte, préférences, langues, zone de danger
    ├── audit/page.tsx                 # Profile Audit
    ├── project-health/page.tsx        # Project Health
    └── themes/
        ├── page.tsx                   # Theme Library + Community
        ├── new/page.tsx               # Theme Builder (nouveau, ?starter=…)
        ├── [id]/page.tsx              # Theme Builder (existant)
        ├── import/page.tsx            # import fichier / URL / GitHub
        └── mixer/page.tsx             # Theme Mixer
```

### `src/components/` — interface

```text
src/components/
├── site-header.tsx            # header public (menu mobile, sélecteur de langue, CTA GitHub)
├── site-footer.tsx            # footer serveur : colonnes, bloc support conditionnel, Back to top
├── github-preview.tsx         # simulation de page de profil GitHub + README rendu
├── markdown.tsx               # react-markdown + GFM + raw + sanitize + démotion H1
├── logo.tsx                   # seul point de rendu de l'artwork GitSkin (next/image)
├── reveal.tsx                 # animation d'apparition (framer-motion)
├── template-thumbnail.tsx     # vignette CSS-only d'un template de skin
├── icons/github-icon.tsx      # icône GitHub SVG maison
├── seo/json-ld.tsx            # injection d'un bloc JSON-LD sérialisé et échappé
├── footer/back-to-top.tsx     # retour en haut (respecte prefers-reduced-motion)
├── i18n/language-selector.tsx # sélecteur (compact dans le header, grille dans settings)
├── i18n/locale-attributes.tsx # ajuste lang/dir côté client — jamais importé (voir ANNEXE)
├── landing/live-demo.tsx      # démo interactive de 4 templates sur la landing
├── ui/                        # badge, button, card, dialog, input, label, skeleton, switch, tabs
├── editor/
│   ├── skin-editor.tsx        # éditeur principal (5 onglets, aperçu, sauvegarde, publication)
│   ├── readme-builder.tsx     # Markdown + barre de snippets + aperçu + IA
│   ├── ai-generator-dialog.tsx# dialogue de génération IA (POST /api/ai/readme)
│   └── fields.tsx             # Field, ColorField, ToggleRow, PanelSection
├── dashboard/
│   ├── sidebar.tsx            # navigation (client) + déconnexion
│   ├── topbar.tsx             # barre supérieure serveur (sync profil, menu compte)
│   ├── skin-card.tsx          # carte de skin (activer, dupliquer, visibilité, supprimer, publier)
│   ├── template-card.tsx      # carte de template + aperçu
│   ├── marketplace-card.tsx   # carte marketplace (like, install)
│   ├── apply-to-github.tsx    # dialogue publication (diff, confirmation, création de dépôt)
│   ├── new-skin-button.tsx    # dialogue de création de skin
│   ├── widget-toggle.tsx      # interrupteur de widget
│   ├── version-row.tsx        # snapshot de README (voir, restaurer)
│   ├── auto-sync-form.tsx     # préférence « prompt de sync »
│   └── disconnect-button.tsx  # déconnexion GitHub confirmée
├── public/install-skin-button.tsx
├── themes/
│   ├── theme-builder.tsx      # builder 8 onglets, undo/redo, autosave, JSON, comparaison
│   ├── theme-library-card.tsx # carte bibliothèque + menu d'actions
│   ├── community-theme-card.tsx
│   ├── theme-public-actions.tsx # like, note, import, export, appliquer
│   ├── theme-importer.tsx     # import fichier/ZIP/URL/GitHub + aperçu
│   ├── theme-mixer.tsx        # mixeur (palette, style, fond, motion)
│   ├── theme-preview.tsx      # aperçu React d'un thème (CSS scopé)
│   ├── theme-preview-dialog.tsx
│   ├── theme-site-preview.tsx # iframe sandbox du site Pages généré
│   └── theme-thumbnail.tsx    # vignette 3D CSS par composition
├── audit/profile-audit.tsx    # tableau de bord d'audit (run, README, apply, snapshots)
└── health/project-health.tsx  # tableau de bord de scan (repos, findings, fixes, export)
```

### `src/lib/` — domaine et infrastructure

```text
src/lib/
├── env.ts           # lecture typée de l'environnement + assertServerConfig()
├── db.ts            # singleton PrismaClient + PrismaPg
├── crypto.ts        # AES-256-GCM, randomToken, sha256, safeEqual
├── session.ts       # createSession / destroySession / getCurrentUser / requireUser
├── session-cookie.ts# nom du cookie + validation de format (partagé avec le middleware)
├── request-ip.ts    # extraction d'IP pour le rate limiting
├── rate-limit.ts    # fixed-window en mémoire (Map, max 10 000 buckets)
├── github.ts        # OAuth, appels REST, lecture/écriture du README
├── redirects.ts     # safeNextPath (anti open-redirect)
├── diff.ts          # statistiques de diff ligne à ligne
├── queries.ts       # lectures Prisma pour skins, dashboard, marketplace
├── seo.ts           # SITE_*, getSiteUrl, JSON-LD (Organization, WebSite, FAQ, TechArticle)
├── site-links.ts    # liens de footer pilotés par variables d'environnement
├── utils.ts         # cn(), formatDate, timeAgo, hex()
├── ai.ts            # client compatible OpenAI (Z.ai)
├── markdown/demote-h1.ts
├── skin/{schema,render,catalog,templates}.ts
├── themes/{schema,compat,catalog,apply,convert,builtin,layout,animations,mixer,io,site,three-d,queries,compatibility,urls}.ts
├── audit/{analyze,fetch,readme}.ts
└── health/{fetch,osv,scan,fixes}.ts
```

### `src/server/actions/` — services applicatifs

```text
src/server/actions/
├── skins.ts    # CRUD skins, activation, duplication, visibilité, likes, widgets, installation
├── themes.ts   # CRUD thèmes, versions, import distant, application, likes/notes, publication GitHub
├── deploy.ts   # préparation + application du déploiement, restauration/suppression de versions
├── account.ts  # sync profil, préférences, déconnexion GitHub, logout
├── audit.ts    # audit de profil, génération de README, application, snapshots
└── health.ts   # liste des dépôts, scan, correctifs + PR, historique, export Markdown
```

### Fichiers d'entrée et points de démarrage

| Type | Fichier | Rôle |
| --- | --- | --- |
| Entrée HTTP (framework) | Next.js App Router | Aucun `server.ts` : Next crée le serveur |
| Layout racine | [src/app/layout.tsx](src/app/layout.tsx) | `<html>`, providers, footer, JSON-LD, toasts, analytics |
| Middleware | [src/middleware.ts](src/middleware.ts) | Redirection des routes `/dashboard/*` sans cookie de session |
| Route OAuth | [src/app/api/auth/github/route.ts](src/app/api/auth/github/route.ts) | Point d'entrée de connexion (`/api/auth/github`) |
| Scripts | [scripts/check-i18n.mjs](scripts/check-i18n.mjs), [scripts/check-deploy.mjs](scripts/check-deploy.mjs) | Vérifications hors runtime web |
| Configuration CLI | [prisma.config.ts](prisma.config.ts) | Charge `.env` puis expose schema/migrations/URL à la CLI |

### Fichiers générés (ne pas éditer)

| Chemin | Généré par | Statut Git |
| --- | --- | --- |
| `src/generated/prisma/**` (14 modèles + client + namespace) | `prisma generate` (`postinstall`, `build`, `typecheck`) | ignoré ([.gitignore](.gitignore) → `src/generated/`) |
| `.next/**` | `next build` / `next dev` | ignoré |
| `i18n-report.json` | `scripts/check-i18n.mjs` | ignoré |
| `next-env.d.ts`, `tsconfig.tsbuildinfo` | Next.js / TypeScript | ignoré |

### Ressources statiques

| Ressource | Chemin | Usage |
| --- | --- | --- |
| Logos/icônes | `public/branding/gitskin-*.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `favicon-32.png` | Header, footer, metadata, manifest |
| Image Open Graph | `public/branding/og-image.png` | `openGraph.images` global et pages publiques |
| Sources d'artwork | `public/branding/source/*.png` | Fichiers source, non référencés par le code |
| JSON Schema | [public/theme.schema.json](public/theme.schema.json) | Servi tel quel sur `/theme.schema.json` |
| Favicon | `public/favicon.ico` | `metadata.icons.shortcut` |

### Documentation et rapports (non exécutables)

| Chemin | Nature |
| --- | --- |
| [README.md](README.md) | Présentation produit, stack, démarrage, limites connues |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Architecture **cible** (frontend statique GitHub Pages + API séparée) et phases de migration — décrit un futur, pas l'état actuel |
| [THEME_FORMAT.md](THEME_FORMAT.md) | Spécification du format de thème |
| [I18N.md](I18N.md) | Politique de traduction |
| [PROFILE_AUDIT.md](PROFILE_AUDIT.md) | Spécification du module d'audit |
| [PROJECT_HEALTH.md](PROJECT_HEALTH.md) | Spécification du module de santé |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Déploiement Vercel |
| `docs/project/*.md` | 13 fiches (overview, tech-stack, architecture, pages, composants, features, base, API, design system, navigation, i18n, config/déploiement, guidelines) |
| `docs/MASTER_PROMPT_GLOBAL.md` | Prompt de génération documentaire |
| `audit/*.md` | 11 rapports (accessibilité, qualité, sécurité, SEO, performance, checklist de déploiement, actions humaines…) |

---

## SECTION 04 — Architecture générale

### Couches applicatives réelles

| Couche | Emplacement | Responsabilité | Frontière |
| --- | --- | --- | --- |
| Présentation (RSC) | `src/app/**/page.tsx`, `layout.tsx` | Chargement des données via `lib/queries` ou Prisma, composition de l'UI, metadata | Ne contient pas de logique métier de rendu README (déléguée à `lib/skin`) |
| Présentation (client) | `src/components/**` (`"use client"`) | Interactions, état local, appels aux Server Actions | Aucun accès direct à la base |
| Entrées HTTP | `src/app/api/**/route.ts`, [src/middleware.ts](src/middleware.ts) | OAuth, IA, export de thème, garde de routes | Pas de HTML |
| Services applicatifs | `src/server/actions/*.ts` (`"use server"`) | Autorisation, validation Zod, orchestration Prisma + GitHub, `revalidatePath` | Aucun JSX |
| Domaine | `src/lib/skin`, `src/lib/themes`, `src/lib/audit`, `src/lib/health`, `src/lib/diff` | Règles pures et déterministes (schémas, rendu, scoring, CSS, ZIP) | **Aucune dépendance à React ni Prisma** |
| Infrastructure | `src/lib/{db,env,crypto,session,github,rate-limit,ai,seo,site-links}` | Prisma, secrets, OAuth, REST GitHub, limitation de débit | Point d'accès unique aux systèmes externes |
| Persistance | [prisma/schema.prisma](prisma/schema.prisma) | 14 modèles PostgreSQL | — |

### Modules et responsabilités

| Module | Responsabilité principale | Dépend de |
| --- | --- | --- |
| `lib/skin` | Modèle de contenu du profil + rendu Markdown déterministe | `lib/utils`, `lib/skin/catalog` |
| `lib/themes` | Contrat de thème versionné, migrations, catalogue, CSS de composition/animation, export ZIP + site statique, mixage | `lib/skin` (uniquement via `apply`/`convert`), `jszip`, `node:dns` |
| `lib/audit` | Collecte GitHub et scoring de profil + génération de README d'audit | `lib/github`, `lib/skin` |
| `lib/health` | Collecte de dépôt bornée, règles de scan, OSV, correctifs | `lib/github`, `lib/health/*` |
| `server/actions` | Cas d'usage transactionnels | `lib/*` |
| `app` | Routage, rendu, metadata | `lib/*`, `server/actions` |

### Flux de communication

1. **Navigateur → Server Action** : appels RPC (POST) générés par Next ; aucune URL publique stable.
2. **Navigateur → Route Handler** : `POST /api/ai/readme`, `GET /api/themes/:id/export`, `GET /api/auth/github[callback]`.
3. **Server Action → Prisma** : lecture/écriture directe via `db`.
4. **Server Action → GitHub REST** : `fetch` avec `Authorization: Bearer <token déchiffré>`.
5. **Serveur → Z.ai** : `POST {ZAI_API_BASE}/chat/completions`.
6. **Serveur → OSV** : `POST https://api.osv.dev/v1/querybatch`.
7. **Serveur → DNS** : résolution pour l'anti-SSRF des imports distants.

### Diagramme 1 — Architecture globale

```mermaid
flowchart LR
  subgraph Browser["Navigateur"]
    UI["React 19 - Client Components"]
    MD["Aperçu Markdown
(react-markdown + sanitize)"]
  end

  subgraph Next["Next.js 15 - application unique"]
    RSC["Server Components
src/app/**/page.tsx"]
    MW["middleware.ts
(garde /dashboard)"]
    API["Route Handlers
/src/app/api/**"]
    ACT["Server Actions
/src/server/actions/**"]
    DOM["Domaine pur
src/lib/{skin,themes,audit,health}"]
    INFRA["Infrastructure
env, db, crypto, session, github, rate-limit"]
  end

  subgraph Data["Données"]
    PG[("PostgreSQL
14 modèles")]
    FS["public/ + exports
(ZIP, JSON)"]
  end

  subgraph Ext["Services externes"]
    GH["GitHub REST + OAuth"]
    AI["Z.ai
(OpenAI-compatible)"]
    OSV["api.osv.dev"]
    IMG["shields.io / readme-stats /
streak / trophy / komarev
(images distantes)"]
  end

  UI --> RSC
  UI --> ACT
  UI --> API
  MW --> RSC
  RSC --> INFRA
  RSC --> DOM
  ACT --> INFRA
  ACT --> DOM
  API --> INFRA
  API --> DOM
  INFRA --> PG
  INFRA --> GH
  INFRA --> AI
  INFRA --> OSV
  INFRA --> FS
  MD -.-> IMG
```

### Diagramme 2 — Architecture frontend

```mermaid
flowchart TD
  ROOT["RootLayout
html lang/dir + JSON-LD + I18nProvider
+ SiteFooter + Toaster + Analytics"]
  ROOT --> PUBLIC["Pages publiques"]
  ROOT --> DL["DashboardLayout
requireUser + Sidebar + Topbar"]

  PUBLIC --> L["/ landing"]
  PUBLIC --> LG["/login"]
  PUBLIC --> D["/docs"]
  PUBLIC --> PS["/s/[slug]"]
  PUBLIC --> PT["/theme/[slug]"]

  DL --> DASH["/dashboard"]
  DL --> SK["/dashboard/skins"]
  DL --> TP["/dashboard/templates"]
  DL --> MP["/dashboard/marketplace"]
  DL --> ED["/dashboard/editor/[id]"]
  DL --> RB["/dashboard/readme-builder"]
  DL --> WG["/dashboard/widgets"]
  DL --> DP["/dashboard/deployments"]
  DL --> IN["/dashboard/integration"]
  DL --> ST["/dashboard/settings"]
  DL --> TSC["Theme Studio
/dashboard/themes/**"]
  DL --> AU["/dashboard/audit"]
  DL --> PH["/dashboard/project-health"]

  L --> GK["GithubPreview + LiveDemo"]
  ED --> SE["SkinEditor"]
  RB --> RBUI["ReadmeBuilder"]
  TSC --> TB["ThemeBuilder"]
  TSC --> TX["ThemeMixer"]
  TSC --> TI["ThemeImporter"]
  AU --> PAD["ProfileAuditDashboard"]
  PH --> PHD["ProjectHealthDashboard"]
```

### Diagramme 3 — Architecture backend

```mermaid
flowchart LR
  subgraph HTTP["Entrées HTTP"]
    A1["GET /api/auth/github"]
    A2["GET /api/auth/github/callback"]
    A3["POST /api/ai/readme"]
    A4["GET /api/themes/[id]/export"]
  end

  subgraph Actions["Server Actions"]
    S["skins.ts"]
    T["themes.ts"]
    D["deploy.ts"]
    AC["account.ts"]
    AU["audit.ts"]
    HE["health.ts"]
  end

  subgraph Lib["Infrastructure & domaine"]
    SESS["session.ts"]
    CRY["crypto.ts"]
    GITH["github.ts"]
    RL["rate-limit.ts"]
    SKIN["skin/render.ts"]
    THEMES["themes/*"]
    AI["ai.ts"]
    AUD["audit/*"]
    HEA["health/*"]
  end

  DB[("PostgreSQL via Prisma")]
  GH["api.github.com"]

  A1 --> GITH
  A2 --> SESS
  A2 --> GITH
  A2 --> CRY
  A2 --> DB
  A3 --> AI
  A3 --> RL
  A3 --> SESS
  A4 --> THEMES
  A4 --> DB
  A4 --> RL
  S --> DB
  S --> SKIN
  T --> DB
  T --> THEMES
  T --> GITH
  D --> DB
  D --> SKIN
  D --> GITH
  AC --> DB
  AC --> GITH
  AC --> SESS
  AU --> DB
  AU --> AUD
  AU --> GITH
  HE --> DB
  HE --> HEA
  HE --> GITH
  SESS --> DB
  GITH --> GH
```

### Diagramme 4 — Architecture des données

```mermaid
erDiagram
  User ||--o| GitHubConnection : "connexion OAuth"
  User ||--o{ Session : "sessions"
  User ||--o{ Skin : "possède"
  User ||--o{ Theme : "possède"
  User ||--o{ Deployment : "publie"
  User ||--o{ SkinVersion : "capture"
  User ||--o{ ThemeVersion : "snapshots"
  User ||--o{ SkinLike : "aime"
  User ||--o{ ThemeLike : "aime"
  User ||--o{ ThemeRating : "note"
  User ||--o{ ProfileAudit : "audite"
  User ||--o{ ProfileSnapshot : "sauvegarde"
  User ||--o{ RepoAudit : "scan"
  Skin ||--o{ SkinVersion : "historique"
  Skin ||--o{ Deployment : "déploiements"
  Skin ||--o{ SkinLike : "likes"
  Theme ||--o{ ThemeVersion : "historique"
  Theme ||--o{ ThemeLike : "likes"
  Theme ||--o{ ThemeRating : "notes"
```

### Diagramme 5 — Architecture des services externes

```mermaid
flowchart TB
  subgraph Own["Contrôlé par l'application"]
    APP["GitSkin server"]
    PG[("PostgreSQL")]
  end
  subgraph GitHub["GitHub"]
    OAUTH["OAuth authorize/token"]
    REST["REST API v2022-11-28
/user, /user/repos,
/repos/../../contents,
/git/trees, /pulls"]
    RAW["raw.githubusercontent.com"]
  end
  subgraph Third["Tiers"]
    ZAI["Z.ai chat/completions"]
    OSV["OSV querybatch"]
    VIS["Images de widgets
(shields.io, readme-stats,
streak-stats, trophy, activity,
komarev, capsule-render,
readme-typing-svg)"]
    VA["Vercel Analytics"]
  end
  BROWSER["Navigateur du visiteur"]

  APP -->|HTTPS + client_secret| OAUTH
  APP -->|Bearer token| REST
  APP -->|import de thème| RAW
  APP -->|API key| ZAI
  APP -->|POST batch| OSV
  APP --> PG
  BROWSER -->|img src| VIS
  BROWSER -->|beacon| VA
```

### Points d'entrée et mécanismes de chargement

- **Chargement serveur** : chaque `page.tsx` est un Server Component asynchrone ; l'authentification est résolue par `getCurrentUser()` (mémoïsé par requête via `cache()` de React).
- **Chargement client** : les composants interactifs sont marqués `"use client"` et reçoivent leurs données sérialisées en props depuis le serveur (aucun fetch initial côté client).
- **Rafraîchissement** : après une mutation, les actions appellent `revalidatePath(...)` ; côté client, `router.refresh()` recharge les Server Components.
- **Garde de route** : deux niveaux — [src/middleware.ts](src/middleware.ts) (format du cookie) puis `getCurrentUser()`/`requireUser()` (validité en base).
- **Chargement différé** : `next/font` (`Inter` avec `display: swap`), `loading.tsx` pour le dashboard, images d'aperçu en `loading="lazy"` + `referrerPolicy="no-referrer"`.

### Interactions frontend/backend

| Action utilisateur | Composant | Frontière | Effet serveur |
| --- | --- | --- | --- |
| Connexion GitHub | `site-header`, `login` | Lien `<a href="/api/auth/github">` | OAuth complet + session |
| Sauvegarder un skin | `SkinEditor` | `updateSkin` (Server Action) | Validation Zod + UPDATE + revalidate |
| Publier | `ApplyToGithub` | `prepareDeployment` puis `applyDeployment` | Lecture GitHub, diff, commit, snapshots |
| Générer un README IA | `AiGeneratorDialog` | `fetch('/api/ai/readme')` | Rate limit + appel Z.ai |
| Exporter un thème | `themeExportUrl` | `GET /api/themes/:id/export` | ZIP/JSON + incrément `downloads` |
| Importer un thème | `ThemeImporter` | `previewRemoteTheme` / `importTheme` | Anti-SSRF, validation, INSERT |
| Appliquer un thème | `ThemeLibraryCard`, `ThemePublicActions` | `applyTheme` | `applyThemeToSkinConfig` + UPDATE |
| Scanner un dépôt | `ProjectHealthDashboard` | `scanRepositoryHealth` | GitHub + OSV + scoring + INSERT |
| Auditer un profil | `ProfileAuditDashboard` | `runProfileAudit` | GitHub + scoring + INSERT |

---

## SECTION 05 — Pages, routes et navigation

### Tableau récapitulatif des pages

| Page | URL | Fichier | Fonction | Services utilisés |
| --- | --- | --- | --- | --- |
| Landing | `/` | [src/app/page.tsx](src/app/page.tsx) | Présenter le produit, démo interactive, templates, FAQ, CTA | `getCurrentUser`, `getServerI18n`, `getSiteUrl`, `SKIN_TEMPLATES`, `BUILTIN_THEME_COUNT` |
| Connexion | `/login` | [src/app/login/page.tsx](src/app/login/page.tsx) | Démarrer l'OAuth GitHub, afficher les erreurs et la configuration manquante | `getCurrentUser`, `assertServerConfig`, `safeNextPath`, `getServerI18n` |
| Documentation | `/docs` | [src/app/docs/page.tsx](src/app/docs/page.tsx) | 13 sections d'aide (quick start, OAuth, thèmes, publication, IA, santé, self-hosting, privacy, licence) | `getCurrentUser`, `buildTechArticle`, `getSiteUrl` |
| Skin public | `/s/[slug]` | [src/app/s/[slug]/page.tsx](src/app/s/[slug]/page.tsx) | Afficher un skin communautaire + installer | `getPublicSkinBySlug`, `renderReadme`, `installSkin` (via composant) |
| Thème public | `/theme/[slug]` | [src/app/theme/[slug]/page.tsx](src/app/theme/[slug]/page.tsx) | Afficher un thème : aperçu React, aperçu Pages, compatibilité, tokens, actions | `getPublicTheme`, `buildThemeSite`, `resolveAnimations`, `templateCompatibility` |
| Dashboard | `/dashboard` | [src/app/dashboard/page.tsx](src/app/dashboard/page.tsx) | Vue d'ensemble (stats, aperçu GitHub, déploiements récents, skin actif, connexion) | `getDashboardData`, `getSkinVersions`, `renderReadme` |
| Mes skins | `/dashboard/skins` | [src/app/dashboard/skins/page.tsx](src/app/dashboard/skins/page.tsx) | Lister/activer/dupliquer/supprimer/partager ses skins | `listSkins`, actions `skins.ts` |
| Templates | `/dashboard/templates` | [src/app/dashboard/templates/page.tsx](src/app/dashboard/templates/page.tsx) | Parcourir les 10 templates, créer un skin depuis un template | `SKIN_TEMPLATES`, `createSkin` |
| Marketplace | `/dashboard/marketplace` | [src/app/dashboard/marketplace/page.tsx](src/app/dashboard/marketplace/page.tsx) | Rechercher/trier/installer/liker des skins publics | `listPublicSkins`, `installSkin`, `toggleSkinLike` |
| Éditeur (index) | `/dashboard/editor` | [src/app/dashboard/editor/page.tsx](src/app/dashboard/editor/page.tsx) | Rediriger vers le skin actif ou `/dashboard/skins` | `getActiveSkin` |
| Éditeur de skin | `/dashboard/editor/[id]` | [src/app/dashboard/editor/[id]/page.tsx](src/app/dashboard/editor/[id]/page.tsx) | Édition complète du skin + aperçu + publication | `getSkin`, `SkinEditor`, `updateSkin`, `prepareDeployment` |
| README Builder | `/dashboard/readme-builder` | [src/app/dashboard/readme-builder/page.tsx](src/app/dashboard/readme-builder/page.tsx) | Éditer le `customMarkdown` d'un skin avec snippets et IA | `listSkins`, `updateSkin`, `renderReadme`, `/api/ai/readme` |
| Widgets | `/dashboard/widgets` | [src/app/dashboard/widgets/page.tsx](src/app/dashboard/widgets/page.tsx) | Activer/désactiver les 7 widgets du skin actif | `getActiveSkin`, `setWidgetEnabled`, `WIDGET_CATALOG`, `TECH_CATALOG` |
| Déploiements | `/dashboard/deployments` | [src/app/dashboard/deployments/page.tsx](src/app/dashboard/deployments/page.tsx) | Journal de publication + historique de versions restaurables | `getDeployments`, `SkinVersion`, `restoreVersion`, `deleteVersion` |
| Intégration | `/dashboard/integration` | [src/app/dashboard/integration/page.tsx](src/app/dashboard/integration/page.tsx) | État OAuth, scopes, dépôt de profil, actions (sync, réautoriser, déconnecter) | `db.gitHubConnection`, `getGithubToken`, `inspectProfileRepository`, `syncProfileForm`, `disconnectGithub` |
| Paramètres | `/dashboard/settings` | [src/app/dashboard/settings/page.tsx](src/app/dashboard/settings/page.tsx) | Compte, préférence de sync, vie privée, langues + couverture, zone de danger | `db.user`, `updateSettings`, `translationCoverage`, `disconnectGithub`, `logout` |
| Theme Library | `/dashboard/themes` | [src/app/dashboard/themes/page.tsx](src/app/dashboard/themes/page.tsx) | Bibliothèque (perso + 101 intégrés) et onglet Communauté, filtres, favoris | `listUserThemes`, `listPublicThemes`, `BUILTIN_THEMES`, `THEME_CATEGORIES` |
| Theme Builder (nouveau) | `/dashboard/themes/new` | [src/app/dashboard/themes/new/page.tsx](src/app/dashboard/themes/new/page.tsx) | Créer un thème, éventuellement depuis `?starter=<slug>` | `getBuiltinTheme`, `listUserThemes`, `createTheme`, `saveTheme` |
| Theme Builder (édition) | `/dashboard/themes/[id]` | [src/app/dashboard/themes/[id]/page.tsx](src/app/dashboard/themes/[id]/page.tsx) | Éditer, versionner, comparer, appliquer, publier | `getThemeForUser`, `getThemeVersions`, `saveTheme`, `applyTheme`, `restoreThemeVersion`, `publishThemeToGithub` |
| Import de thème | `/dashboard/themes/import` | [src/app/dashboard/themes/import/page.tsx](src/app/dashboard/themes/import/page.tsx) | Importer depuis fichier, ZIP, URL ou dépôt GitHub | `previewRemoteTheme`, `importTheme`, `parseThemeDocument` |
| Theme Mixer | `/dashboard/themes/mixer` | [src/app/dashboard/themes/mixer/page.tsx](src/app/dashboard/themes/mixer/page.tsx) | Combiner palette + style + fond + motion, puis sauvegarder | `mixTheme`, `createTheme` |
| Profile Audit | `/dashboard/audit` | [src/app/dashboard/audit/page.tsx](src/app/dashboard/audit/page.tsx) | Auditer, générer un README, appliquer bio/README, restaurer un snapshot | `runProfileAudit`, `generateAuditReadme`, `applyAuditChanges`, `restoreProfileSnapshot` |
| Project Health | `/dashboard/project-health` | [src/app/dashboard/project-health/page.tsx](src/app/dashboard/project-health/page.tsx) | Scanner un dépôt, filtrer les findings, appliquer des correctifs, exporter | `listAuditableRepositories`, `scanRepositoryHealth`, `applyHealthFixes`, `exportHealthReport` |
| 404 | toute URL inconnue | [src/app/not-found.tsx](src/app/not-found.tsx) | Page d'erreur localisée + retour accueil/templates | `getServerI18n` |

### Routes techniques (metadata et fichiers)

| Route | Fichier | Type | Détail |
| --- | --- | --- | --- |
| `/robots.txt` | [src/app/robots.ts](src/app/robots.ts) | Métadonnée Next | `Disallow: /` si preview/local/APP_URL localhost, sinon `allow /` + `disallow /dashboard, /api` + `sitemap` |
| `/sitemap.xml` | [src/app/sitemap.ts](src/app/sitemap.ts) | Métadonnée Next | `revalidate = 3600` ; `/`, `/docs`, puis tous les skins et thèmes publics |
| `/manifest.webmanifest` | [src/app/manifest.ts](src/app/manifest.ts) | Métadonnée Next | Nom, couleurs `#050508`, 3 icônes dont une maskable |
| `/theme.schema.json` | [public/theme.schema.json](public/theme.schema.json) | Statique | JSON Schema du format de thème |
| `/branding/*` | `public/branding/**` | Statique | `Cache-Control: public, max-age=31536000, immutable` (via next.config) |
| `/favicon.ico` | `public/favicon.ico` | Statique | — |

### Routes API

| Méthode | Route | Fichier | Runtime | Auth |
| --- | --- | --- | --- | --- |
| GET | `/api/auth/github` | [route.ts](src/app/api/auth/github/route.ts) | `nodejs`, `force-dynamic` | Publique, rate limité par IP |
| GET | `/api/auth/github/callback` | [route.ts](src/app/api/auth/github/callback/route.ts) | `nodejs`, `force-dynamic` | Publique + cookies de state/PKCE |
| POST | `/api/ai/readme` | [route.ts](src/app/api/ai/readme/route.ts) | `nodejs`, `force-dynamic` | Session requise |
| GET | `/api/themes/[id]/export` | [route.ts](src/app/api/themes/[id]/export/route.ts) | `nodejs`, `force-dynamic` | Thème public ou propriétaire |

Détail complet : [SECTION 09](#section-09--api-et-intégrations-externes).

### Détail par page : layout, composants, données, permissions

#### `/` — Landing
- **Type** : Server Component asynchrone, publique. Rendue dynamiquement en pratique car `getCurrentUser()` lit les cookies (DÉDUIT : aucun `export const dynamic` déclaré).
- **Layout** : `RootLayout` (header public `SiteHeader`, footer global `SiteFooter`).
- **Sous-composants** : `SiteHeader`, `LiveDemo` (client), `TemplateThumbnail`, `Reveal`, `Button`, `Badge`, `JsonLd` ×2.
- **Données** : 6 premiers `SKIN_TEMPLATES`, `BUILTIN_THEME_COUNT`, nombre de compositions, textes i18n (`landing.*`).
- **Actions** : CTA vers `/api/auth/github` (avec `?next=` pour les templates), ancres `#templates`, `#features`, `#how-it-works`, `#security`, `#faq`, lien `/docs`.
- **SEO** : `alternates.canonical = APP_URL + "/"`, JSON-LD `SoftwareApplication` + `FAQPage`.

#### `/login` — Connexion
- **Type** : Server Component, `robots: { index: false, follow: false }`, titre `absolute` traduit.
- **Query params** : `error` (`oauth_not_configured`, `access_denied`, `invalid_state`, `missing_code`, `oauth_failed`, `rate_limited`), `next` (assaini par `safeNextPath`).
- **Comportement** : si un utilisateur est déjà connecté et qu'aucune erreur n'est demandée → `redirect('/dashboard')`.
- **Données** : `assertServerConfig()` liste les noms des variables manquantes (jamais de valeurs).
- **Sous-composants** : `Logo`, `Github`, `LanguageSelector`, `Button`.

#### `/docs`
- **Type** : contenu statique ; lit `getCurrentUser()` pour le header.
- **Structure** : tableau `sections` avec ancres `quick-start`, `github-oauth`, `designing`, `theme-studio`, `publishing`, `ai`, `marketplace`, `languages`, `project-health`, `self-hosting`, `architecture`, `privacy`, `license` ; sommaire latéral sticky.
- **JSON-LD** : `TechArticle`.
- **Cibles internes** : `/docs#project-health`, `/docs#theme-studio`, `/docs#privacy`, `/docs#license`, `/docs#quick-start`.

#### `/dashboard` — Vue d'ensemble
- **Type** : Server Component protégé ; le layout est `force-dynamic`.
- **Données** : `getDashboardData` (skins, skin actif, 5 derniers déploiements, nombre de versions, user + connexion), `getSkinVersions`, README rendu à la volée.
- **Sous-composants** : `GithubPreview`, `ApplyToGithub`, `NewSkinButton`, `TemplateThumbnail`, `Card*`, `Badge`, `StatCard`/`QuickLink` (locaux).
- **Actions** : créer un skin, publier, éditer, ouvrir le README builder, liens rapides.

#### `/dashboard/editor/[id]`
- **Params** : `id` (skin). `notFound()` si le skin n'appartient pas à l'utilisateur.
- **Props transmises à `SkinEditor`** : skin (id, nom, description, config, isActive, isPublic, slug), profil, stats (followers/following/repos), `autoSync`.
- **Hooks internes** : `useState`, `useMemo` (rendu du README), `useEffect` (raccourci clavier `Ctrl/Cmd+S`), `useRouter`.

#### `/dashboard/readme-builder`
- **Query param** : `skin` (id). Sélection initiale = `skin` → sinon skin actif → sinon premier skin.
- **Données** : liste des skins (id, nom, description, config, isActive) + profil.

#### `/dashboard/themes`
- **Query params** : `tab` (`library` | `community`), `category`, `q`, `fav` (`1`), `sort` (`recent`, `popular`, `rating`, `downloads`).
- **Données** : thèmes possédés (`listUserThemes`), 101 thèmes intégrés (`BUILTIN_THEMES`), thèmes publics uniquement si `tab=community`.
- **Filtrage** : côté serveur pour la communauté (Prisma) et en mémoire pour la bibliothèque (catégorie, recherche, favoris).

#### `/dashboard/themes/new`
- **Query param** : `starter` (slug d'un thème intégré) → préremplit le document avec ce thème, nom « X Custom », `version: 1.0.0`.

#### `/dashboard/widgets`
- **Type** : lit le skin actif ; si absent, avertit et n'affiche aucun interrupteur.
- **Action** : `setWidgetEnabled(skinId, widgetId, enabled)` avec `widgetId` validé par `z.enum`.

#### `/dashboard/audit`
- **Données** : connexion GitHub, token déchiffrable, 20 derniers `ProfileSnapshot`.
- **Props** : `username`, `connected`, `scopes`, `initialSnapshots`.
- **Contrôle UI** : `canEditProfile` = la scope `user` est présente — sinon l'application de bio est désactivée.

#### `/dashboard/project-health`
- **Données** : connexion GitHub + token ; la liste des dépôts est chargée côté client via `listAuditableRepositories()`.

#### `/s/[slug]` et `/theme/[slug]`
- **Type** : publics, `dynamic = "force-dynamic"`, 404 si entité non publique ou absente.
- **SEO** : `generateMetadata` avec canonical relatif (`/s/<slug>`, `/theme/<slug>`) et Open Graph/Twitter utilisant `/branding/og-image.png`.
- **Actions** : `/s/[slug]` → se connecter pour installer, ou installer ; `/theme/[slug]` → like, note (1–5), import dans la bibliothèque, appliquer au skin actif, export JSON/ZIP.

### Catégorisation des routes

| Catégorie | Routes |
| --- | --- |
| Publiques | `/`, `/login`, `/docs`, `/s/[slug]`, `/theme/[slug]`, `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/theme.schema.json`, `/api/auth/github*`, `/api/themes/[id]/export` (si thème public) |
| Privées (session) | `/dashboard/**` (18 routes), `POST /api/ai/readme`, `/api/themes/[id]/export` pour un thème privé |
| Administratives | **NON TROUVÉ** : aucun rôle admin, aucune route d'administration, aucun modèle de rôle en base |
| Dynamiques | `/dashboard/editor/[id]`, `/dashboard/themes/[id]`, `/s/[slug]`, `/theme/[slug]`, `/api/themes/[id]/export` |
| API | 4 Route Handlers (voir SECTION 09) |

### Redirections et navigation forcée

| Déclencheur | Source | Destination |
| --- | --- | --- |
| Cookie de session absent/invalide sur `/dashboard/*` | [src/middleware.ts](src/middleware.ts) | `/login?next=<pathname>` |
| Utilisateur connecté sur `/login` sans erreur | [src/app/login/page.tsx](src/app/login/page.tsx) | `/dashboard` |
| `/dashboard/editor` sans id | [src/app/dashboard/editor/page.tsx](src/app/dashboard/editor/page.tsx) | `/dashboard/editor/<skin actif>` sinon `/dashboard/skins` |
| Connexion OAuth réussie | callback | `safeNextPath(cookie next)` → défaut `/dashboard` |
| Erreur OAuth | callback | `/login?error=<raison>` |
| Déconnexion GitHub | `disconnectGithub()` | Session détruite ; le client pousse vers `/login` |
| `logout()` | Server Action | `/` |
| Configuration OAuth absente | `/api/auth/github` | `/login?error=oauth_not_configured` |
| Rate limit OAuth | `/api/auth/github` | `/login?error=rate_limited` |

`safeNextPath` ([src/lib/redirects.ts](src/lib/redirects.ts)) refuse : valeurs vides, non absolues, `//`, antislash, caractères de contrôle et toute URL dont l'origine diffère d'une base interne factice — protection anti open-redirect **CONFIRMÉ**.

### Pages d'erreur

| Cas | Comportement |
| --- | --- |
| URL inconnue | `not-found.tsx` (404 localisé, `main#main`) |
| Entité absente ou non publique | `notFound()` dans `/s/[slug]`, `/theme/[slug]`, `/dashboard/editor/[id]`, `/dashboard/themes/[id]` |
| Erreurs d'action | Pas de page dédiée : codes retournés (`{ ok: false, error }`) affichés en toast ou en texte |
| Erreur globale non capturée | Aucun `error.tsx` / `global-error.tsx` **NON TROUVÉ** → comportement par défaut de Next.js |

### Diagramme de navigation

```mermaid
flowchart TD
  START(["Visiteur"]) --> HOME["/"]
  HOME --> LOGIN["/login"]
  HOME --> DOCS["/docs"]
  HOME --> PUBLIC_SKIN["/s/[slug]"]
  HOME --> PUBLIC_THEME["/theme/[slug]"]
  LOGIN -->|OAuth GitHub| DASH["/dashboard"]
  DOCS --> HOME
  PUBLIC_SKIN -->|se connecter| LOGIN
  PUBLIC_SKIN -->|installer| DASH_EDITOR["/dashboard/editor/[id]"]
  PUBLIC_THEME -->|import / appliquer| DASH_THEMES["/dashboard/themes"]

  DASH --> SKINS["/dashboard/skins"]
  DASH --> TEMPLATES["/dashboard/templates"]
  DASH --> MARKET["/dashboard/marketplace"]
  DASH --> EDITOR["/dashboard/editor/[id]"]
  DASH --> README["/dashboard/readme-builder"]
  DASH --> WIDGETS["/dashboard/widgets"]
  DASH --> DEPLOY["/dashboard/deployments"]
  DASH --> INTEG["/dashboard/integration"]
  DASH --> SETTINGS["/dashboard/settings"]
  DASH --> THEMES["/dashboard/themes"]
  DASH --> AUDIT["/dashboard/audit"]
  DASH --> HEALTH["/dashboard/project-health"]

  TEMPLATES -->|créer| EDITOR
  SKINS -->|dupliquer / activer| EDITOR
  SKINS -->|publier| DEPLOY
  EDITOR -->|publier| DEPLOY
  THEMES --> THEMES_NEW["/dashboard/themes/new"]
  THEMES --> THEMES_ID["/dashboard/themes/[id]"]
  THEMES --> THEMES_IMPORT["/dashboard/themes/import"]
  THEMES --> THEMES_MIXER["/dashboard/themes/mixer"]
  THEMES_ID -->|sauver / appliquer| THEMES
  THEMES_ID -->|publier sur GitHub| DEPLOY
  THEMES_NEW --> THEMES_ID
  HEALTH -->|ouvrir PR| DEPLOY
  AUDIT -->|appliquer README| DEPLOY
```

---

## SECTION 06 — Fonctionnalités du projet

### F1 — Connexion GitHub (OAuth 2.0 + PKCE) et compte

- **Description fonctionnelle** : un visiteur se connecte avec GitHub ; un compte local est créé ou mis à jour ; un jeton chiffré est stocké côté serveur ; une session opaque est posée en cookie.
- **Objectif utilisateur** : accéder au dashboard sans mot de passe, en autorisant l'écriture sur ses dépôts publics.
- **Pages** : `/login`, `/api/auth/github`, `/api/auth/github/callback`.
- **Fichiers** : [route.ts](src/app/api/auth/github/route.ts), [callback/route.ts](src/app/api/auth/github/callback/route.ts), [src/lib/github.ts](src/lib/github.ts), [src/lib/crypto.ts](src/lib/crypto.ts), [src/lib/session.ts](src/lib/session.ts).
- **Fonctions principales** : `GET()` (start), `GET()` (callback), `githubOauthUrl`, `exchangeGithubCode`, `fetchGithubProfile`, `fetchPrimaryEmail`, `saveGithubConnection`, `createSession`.
- **Données manipulées** : `User` (upsert par `githubId`), `GitHubConnection` (jeton chiffré + scopes), `Session` (token + `expiresAt`).
- **API sollicitées** : `https://github.com/login/oauth/authorize`, `https://github.com/login/oauth/access_token`, `GET /user`, `GET /user/emails`.
- **Déclencheurs** : clic « Continue with GitHub » (header, landing, login, settings, integration).
- **Conditions** : `GITHUB_CLIENT_ID` et `GITHUB_CLIENT_SECRET` présents ; state identique au cookie ; code présent ; échange réussi.
- **Limites** : rate limit 30 démarrages/min par IP. Cookies `gss_oauth_state`, `gss_oauth_verifier`, `gss_oauth_next` en `httpOnly`, `SameSite=Lax`, `maxAge=600`, `secure` en production.
- **Interactions** : alimente F2–F17 (toutes les actions GitHub nécessitent la connexion).

### F2 — Éditeur de skin (contenu du profil)

- **Description** : édition structurée du profil en 5 onglets : *Identity*, *Theme*, *Header*, *Widgets*, *Content*.
- **Objectif** : composer un README sans écrire de Markdown, avec sauvegarde explicite et aperçu permanent.
- **Pages** : `/dashboard/editor/[id]`.
- **Composants** : [skin-editor.tsx](src/components/editor/skin-editor.tsx), [fields.tsx](src/components/editor/fields.tsx) (`Field`, `ColorField`, `ToggleRow`, `PanelSection`), [github-preview.tsx](src/components/github-preview.tsx).
- **Fonctions** : `updateIdentity`, `updateTheme`, `updateHeader`, `toggleTech`, `save()` (→ `updateSkin`), `setApplySignal` (ouvre le dialogue de publication quand `autoSync`).
- **État local** : `config`, `name`, `description`, `tab`, `mobileView`, `saving`, `applySignal`, `savedSnapshot` (détection `dirty`).
- **Hooks** : `useState`, `useMemo`, `useEffect` (raccourci `Ctrl/Cmd+S`), `useRouter`.
- **Données** : `Skin.configuration` (JSON validé par `parseSkinConfig`), `Skin.colors` (duplicat de `config.theme`).
- **Conditions** : skin appartenant à l'utilisateur (`getSkin(userId, id)` → `notFound()` sinon) ; validation `validateSkinConfig` avant envoi ; Zod côté serveur.
- **Rendu** : les champs texte sont limités (nom 80, bio 800, sections ≤ 12, tech ≤ 40, `customMarkdown` ≤ 20 000).

### F3 — Aperçu GitHub (renderer déterministe)

- **Description** : `renderReadme(config, profile)` produit le Markdown final ; `GithubPreview` simule la page de profil GitHub et rend ce Markdown (via `Markdown` + `rehype-sanitize`).
- **Objectif** : garantir que l'aperçu et le fichier publié proviennent du **même** renderer.
- **Fichiers** : [src/lib/skin/render.ts](src/lib/skin/render.ts), [src/components/github-preview.tsx](src/components/github-preview.tsx), [src/components/markdown.tsx](src/components/markdown.tsx), [src/lib/markdown/demote-h1.ts](src/lib/markdown/demote-h1.ts).
- **Blocs produits** (dans l'ordre) : header (bannière capsule-render ou image, avatar optionnel, `# Hi, I'm …`, headline, sous-titre, lignes de typing, méta lieu/site/email, badges sociaux), about, stack technique (shields.io), widgets (stats/top-langs côte à côte, streak, trophées, activité), sections utilisateur, Markdown personnalisé, compteur de visites, footer. Les blocs sont joints par le séparateur choisi (`none`, `line`, `dots`, `gradient`).
- **Services externes** : images distantes autorisées par `next.config.ts` (mais générées en `<img>` Markdown, pas via `next/image`).
- **Sécurité** : le HTML du README est assaini (`img`, `div`, `p`, `a` étendus ; protocoles `http`, `https`, `mailto`) ; les H1 du README sont rétrogradés en H2 pour la page hôte.

### F4 — Templates de skins

- **Description** : 10 templates prédéfinis (`SKIN_TEMPLATES`) : Minimal Developer, Cyberpunk, Midnight Purple, Ocean Blue, Neon Green, Terminal Hacker, Apple Inspired, Creative Designer, Open Source Contributor, Professional Developer, répartis en 4 catégories (Minimal, Bold, Professional, Creative).
- **Fichier** : [src/lib/skin/templates.ts](src/lib/skin/templates.ts) (`SKIN_TEMPLATES`, `getTemplate`, `DEMO_PROFILE`).
- **Utilisation** : `createSkin` applique `template.config` ou `defaultSkinConfig` ; l'UI propose un aperçu en modale (`TemplateCard`), la landing en montre 6.
- **Données** : template = `{ id, name, description, category, tags, config: SkinConfig }` (config parsée par `parseSkinConfig`).

### F5 — Widgets

- **Description** : 7 widgets activables individuellement : `stats`, `languages`, `streak`, `trophies`, `activity`, `visitors`, `socialBadges` (catalogue dans [src/lib/skin/catalog.ts](src/lib/skin/catalog.ts)).
- **Pages** : `/dashboard/widgets` (skin actif uniquement) et onglet Widgets de l'éditeur.
- **Action** : `setWidgetEnabled(skinId, widgetId, enabled)` — vérifie la propriété du skin et valide `widgetId` par `z.enum`, puis fusionne dans `configuration.widgets`.
- **Paramètres exposés** : icônes (`showIcons`), commits privés (`includeAllCommits`), layout et nombre de langages, colonnes de trophées, nombre de jours d'activité, libellé du compteur.
- **Dépendances externes** : `github-readme-stats.vercel.app`, `streak-stats.demolab.com`, `github-profile-trophy.vercel.app`, `github-readme-activity-graph.vercel.app`, `komarev.com/ghpvc`, `img.shields.io`.
- **Limite** : si le visiteur du profil n'a pas accès réseau à ces services, les images ne s'affichent pas (documenté dans le README).

### F6 — README Builder + générateur IA

- **Description** : éditeur Markdown dédié au champ `customMarkdown` d'un skin, avec barre de snippets (titres, image, badge, tableau, code, séparateur), aperçu live, vue Markdown brut et bouton « AI draft ».
- **Pages** : `/dashboard/readme-builder`.
- **Composants** : [readme-builder.tsx](src/components/editor/readme-builder.tsx), [ai-generator-dialog.tsx](src/components/editor/ai-generator-dialog.tsx).
- **Fonctions** : `switchSkin` (confirmation si modifications non sauvegardées), `insert(before, after, placeholder)`, `save()` (→ `updateSkin` avec la config complète du skin sélectionné).
- **API** : `POST /api/ai/readme` — Zod `{ role, skills, highlights?, tone }`, auth requise, `content-length` ≤ 16 384, rate limit **5/min/utilisateur**, réponses 401/413/422/429/502/503.
- **Service** : [src/lib/ai.ts](src/lib/ai.ts) → `POST {ZAI_API_BASE}/chat/completions`, modèle `ZAI_MODEL` (défaut `glm-4.6`), `temperature 0.6`, timeout 30 s, prompt système imposant 4 sections et ≤ 250 mots, réponse nettoyée des fences et tronquée à 8 000 caractères.
- **Condition d'échec attendue** : sans `ZAI_API_KEY` → `503` avec `code: "AI_NOT_CONFIGURED"` ; le reste de l'application continue de fonctionner.

### F7 — Publication sur GitHub (apply to GitHub)

- **Description** : publication en deux temps — `prepareDeployment` (lecture distante + rendu + diff) puis `applyDeployment` (confirmation explicite + commit).
- **Composant** : [apply-to-github.tsx](src/components/dashboard/apply-to-github.tsx) (dialogue : diff, version brute, consentement de création de dépôt).
- **Fichiers** : [src/server/actions/deploy.ts](src/server/actions/deploy.ts), [src/lib/github.ts](src/lib/github.ts), [src/lib/diff.ts](src/lib/diff.ts).
- **Étapes serveur** :
  1. `requireUser()` → skin possédé → jeton déchiffré → vérification de la scope `public_repo` ou `repo`.
  2. `inspectProfileRepository(username, token)` : existence du dépôt `<username>/<username>`, branche par défaut, `README.md` (contenu + blob SHA).
  3. `renderReadme` puis `diffStats(current, next)`.
  4. `applyDeployment` : rate limit **10/min**, `z.literal(true)` sur `confirmed`, création du dépôt seulement si `createRepo` et confirmation, `inspectWithRetry` (3 essais × 500 ms) après création.
  5. Refus si README identique (« already up to date »).
  6. Détection de conflit : si `expectedSha !== remote.sha` → erreur demandant de recharger l'aperçu.
  7. `putReadme` (committer `GitHub Skin Studio <bot@github-skin-studio.dev>`), écriture de `SkinVersion` (sauvegarde de l'ancien contenu), `Deployment` (`success`, commit SHA), `user.lastSyncedAt`, puis transaction rendant le skin actif et stockant `readme`.
  8. En cas d'erreur : `Deployment` enregistré en `failed` avec `error` tronqué à 500 caractères.
- **Garanties** : rien n'est écrit sans `confirmed: true` ; un conflit n'écrase jamais le README distant.

### F8 — Historique de versions (skins) et restauration

- **Description** : chaque publication capture le README remplacé (ou un enregistrement `Initial README backup`), numéroté par `max(version)+1` par skin.
- **Pages** : `/dashboard/deployments` (liste + `VersionRow`), `/dashboard` (aperçu des dernières versions).
- **Actions** : `restoreVersion(versionId)` réapplique `config` et `readme` au skin (**sans publier**), `deleteVersion(versionId)`.
- **Contrainte** : `@@unique([skinId, version])` ; la restauration est filtrée par `userId`.

### F9 — Marketplace de skins

- **Description** : publication d'un skin dans la galerie (`isPublic`), recherche plein texte (nom/description, insensible à la casse), tri `recent` / `popular` (likes) / `installs`, page publique `/s/<slug>`, installation (copie dans la bibliothèque de l'utilisateur) et likes.
- **Actions** : `setSkinVisibility`, `installSkin` (refus si le skin est déjà à soi, `installs + 1`), `toggleSkinLike` (unicité `(skinId, userId)`), `duplicateSkin`.
- **Requêtes** : `listPublicSkins`, `getPublicSkinBySlug` ([src/lib/queries.ts](src/lib/queries.ts)).
- **Données affichées** : auteur (username, avatar), likes, installs, palette, aperçu README rendu avec le profil de l'auteur.

### F10 — Theme Studio : bibliothèque, builder, versions

- **Description** : gestion complète de thèmes JSON versionnés. La bibliothèque agrège les thèmes de l'utilisateur et les **101 thèmes intégrés** (51 « core » + 50 de la collection 3D CSS). Le builder expose 8 onglets : Colors, Type, Style, Layout, Motion, Banner, Meta, JSON.
- **Pages** : `/dashboard/themes`, `/dashboard/themes/new`, `/dashboard/themes/[id]`.
- **Composants** : [theme-builder.tsx](src/components/themes/theme-builder.tsx), [theme-library-card.tsx](src/components/themes/theme-library-card.tsx), [theme-thumbnail.tsx](src/components/themes/theme-thumbnail.tsx), [theme-preview.tsx](src/components/themes/theme-preview.tsx), [theme-preview-dialog.tsx](src/components/themes/theme-preview-dialog.tsx).
- **Fonctions du builder** : `commit` (+ historique), `patchColors/Typography/Components/Banner/Widgets/Layout/Animations`, `undo`/`redo` (jusqu'à 60 états), `persist(createVersion)`, `applyNow`, `applyJson`, `restore(versionId)`, `downloadJson`, `publishToGithub`, comparaison côte à côte (`compareOptions`).
- **Autosave** : brouillon local dans `localStorage` sous `gss-theme-draft:<id|new>` (debounce 400 ms) + autosave serveur débouncé à 1 400 ms via `saveTheme({ createVersion: false })` pour les thèmes existants ; statut `idle | saving | synced | error`.
- **Versionnement** : un save explicite (`createVersion: true`) crée un `ThemeVersion` et incrémente le patch (`bumpPatch`) si la version n'a pas changé ; `restoreThemeVersion` crée un nouveau snapshot « Restored from X ».
- **Actions** : `createTheme`, `saveTheme`, `duplicateTheme` (incrémente `installs` du thème source), `deleteTheme`, `setDefaultTheme` (transaction exclusive), `toggleThemeFavorite`, `setThemeVisibility`.
- **Validation** : `parseThemeDocument` (migration + Zod + limite 200 000 caractères sérialisés).
- **Hooks** : `useState`, `useRef`, `useEffect`, `useRouter`.

### F11 — Import et export de thèmes

- **Import (client)** : [theme-importer.tsx](src/components/themes/theme-importer.tsx) — trois modes : fichier JSON, ZIP (lecture de `theme.json` uniquement via JSZip), URL HTTPS, ou dépôt GitHub (`owner/repo`, chemin, branche). Contrôles : 200 000 octets pour le thème (5 Mo pour le fichier), rejet de `<script`/`javascript:`.
- **Import (serveur)** : `previewRemoteTheme` (aperçu, rien n'est stocké ; rate limit **10/min** par utilisateur) puis `importTheme` (création + snapshot « Imported theme »).
- **Protection SSRF** : `assertSafeHttpsUrl` exige HTTPS, refuse credentials, port ≠ 443, `localhost`, `.local`, `.internal`, résout le DNS et rejette les adresses privées (RFC1918, link-local, ULA, loopback, CGNAT), suit au maximum 3 redirections en revalidant chaque saut, timeout 15 s.
- **Export (serveur)** : `GET /api/themes/:id/export?format=json|zip` — accepte `builtin:<slug>` ou un id en base ; thème privé réservé au propriétaire (403 sinon) ; incrémente `downloads` lorsque le thème vient de la base. Rate limit **60/min** par IP.
- **Contenu du ZIP** ([src/lib/themes/io.ts](src/lib/themes/io.ts)) : `theme.json`, `README.md`, `THEME.md` (tokens, composition, animations), `LICENSE`, `site/index.html`, `site/styles.css`, `site/theme.json`, `site/README.md`, `.nojekyll`, `assets/banner.svg`, `assets/thumbnail.*` si un data-URI est fourni.
- **Site statique** : `buildThemeSite(document, meta)` retourne `{ html, css, standalone }` — HTML + CSS sans JavaScript, animations CSS désactivées sous `prefers-reduced-motion`.

### F12 — Theme Mixer

- **Description** : fusion d'un thème de base avec une palette (10 options dont « garder la base »), un style de composants (6), un fond animé (9) et un pack de motion (6 presets).
- **Fichiers** : [src/lib/themes/mixer.ts](src/lib/themes/mixer.ts), [theme-mixer.tsx](src/components/themes/theme-mixer.tsx).
- **Fonction** : `mixTheme(selection)` → `{ theme, notes }` ; règles déterministes documentées : palette remplace les 15 tokens, style applique `components` puis `rules`, « none » désactive tout (durationMs plancher à 100), fonds sombres remplacés sur palette claire (`starfield→animated-gradient`, `aurora→floating-orbs`, `matrix-rain→moving-grid`), `neon-glow` retiré sur thème clair, déduplication et plafonds (6 effets, 5 interactions).
- **Sauvegarde** : le résultat est un document normal créé via `createTheme` (nom « base × Palette + Style », version 1.0.0).
- **Extras** : `randomMixIds()` pour le bouton « Surprise me ».

### F13 — Pages publiques de thème, likes, notes, publication GitHub

- **Page** : `/theme/[slug]` — aperçu React, aperçu du site Pages en iframe sandbox (`sandbox="allow-same-origin"`, desktop 100 % / mobile 390 px), tableau de compatibilité README/Pages, tokens de design, métriques (note moyenne, installs, téléchargements).
- **Actions** : `toggleThemeLike` (thème public requis), `rateTheme` (entier 1–5, `upsert` sur `(themeId, userId)`), `duplicateTheme`, `applyTheme`, export JSON/ZIP.
- **Publication GitHub** : `publishThemeToGithub(themeId, repoName?)` — rate limit **5/min**, scope `public_repo`/`repo` requise, crée le dépôt si absent, écrit `README.md` puis `theme.json` (lecture préalable des SHA pour mise à jour), nom de dépôt assaini et tronqué à 70 caractères.
- **Données** : `getPublicTheme` calcule `likes`, `rating` (moyenne arrondie à 0,1), `ratingCount`, `versionCount`, `likedByMe`, `myRating`, `isOwn`.

### F14 — GitHub Profile Audit

- **Description** : audit déterministe du profil public, de ses dépôts et du README de profil ; score pondéré sur 10 catégories ; findings par sévérité ; détection de technologies ; classement des projets ; proposition de bio normalisée ; génération d'un README dans 5 styles.
- **Pages** : `/dashboard/audit`. **Composant** : [profile-audit.tsx](src/components/audit/profile-audit.tsx).
- **Catégories et poids** ([src/lib/audit/analyze.ts](src/lib/audit/analyze.ts)) : identity 15, description 15, readme 15, visual 5, technologies 10, projects 15, statistics 10, social 5, responsive 5, accessibility 5.
- **Fonctions** : `collectAuditInput` (profil + 100 dépôts + enrichissement des 8 meilleurs candidats avec README/releases + README de profil), `analyzeProfile`, `analyzeReadme`, `detectSkills`, `rankProjects`, `normalizeBio`, `detectTypos`, `fixImpact` ; génération : `generateReadme`, `README_STYLES` (premium-developer, minimal-developer, futuristic-developer, creative-portfolio, professional-fullstack), `buildAuditSkinConfig`.
- **Actions serveur** : `runProfileAudit(positioning?)` (rate limit **6/min**), `generateAuditReadme`, `applyAuditChanges` (rate limit **5/min**), `listProfileSnapshots`, `restoreProfileSnapshot`.
- **Données** : `ProfileAudit` (`score`, `report` JSON, `input` JSON), `ProfileSnapshot`.
- **Conditions** : jeton GitHub requis ; mise à jour de bio exige la scope `user` ; écritures uniquement après confirmation explicite (`bio` et/ou `applyReadme`).
- **Robustesse** : les erreurs GitHub 403/429 sur l'enrichissement d'un dépôt sont ignorées (`safe()` retourne `null`) au lieu de faire échouer l'audit ; les messages d'erreur de base de données ne sont jamais renvoyés au navigateur.

### F15 — Snapshots de profil (undo réel)

- **Description** : avant toute écriture GitHub (bio ou README), l'état courant est enregistré dans `ProfileSnapshot` (`kind: profile | readme`).
- **Restauration** : `restoreProfileSnapshot(id)` — pour `profile` : `PATCH /user` avec les champs sauvegardés ; pour `readme` : relecture du SHA puis `PUT` du contenu sauvegardé ; marque `restoredAt` (un snapshot déjà restauré n'est plus proposé).
- **Limite** : si le dépôt de profil n'existe plus, la restauration de README échoue avec un message explicite.

### F16 — Project Health : scan de dépôt

- **Description** : scan borné d'un dépôt (mode `quick` ou `full`) avec score par catégorie, findings, checks exécutés/ignorés et couverture explicite.
- **Pages** : `/dashboard/project-health`. **Composant** : [project-health.tsx](src/components/health/project-health.tsx).
- **Catégories et poids** ([src/lib/health/scan.ts](src/lib/health/scan.ts)) : security 25, dependencies 15, quality 20, performance 15, accessibility 10, seo 5, health 10.
- **Collecte** : `listAuditableRepositories` (`GET /user/repos?per_page=100&sort=pushed&affiliation=owner,collaborator,organization_member`), `fetchRepoSnapshot` (métadonnées du dépôt, dernier commit de la branche par défaut, arbre récursif, puis contenus des fichiers texte/config retenus, répertoires lourds ignorés : `node_modules/`, `.git/`, `.next/`, `dist/`, `build/`, `coverage/`, `.turbo/`, `vendor/`, `out/`).
- **Dépendances** : `parseManifests` (extraction des dépendances) puis `queryOsv` (`POST https://api.osv.dev/v1/querybatch`, max 80 requêtes).
- **Analyse** : `scanRepository({ snapshot, mode, dependencies })` ; `reportToMarkdown(report)` pour l'export.
- **Actions serveur** : `scanRepositoryHealth` (rate limit **4/min**), `listRepoAudits`, `exportHealthReport`, `applyHealthFixes`.
- **Données** : `RepoAudit` (owner, name, commitSha, mode, overall nullable, coverage, findings, report JSON).
- **Règle affichée** : un score n'existe que pour un check exécuté ; les checks ignorés sont listés avec leur raison (CONFIRMÉ dans le modèle de rapport et l'UI).

### F17 — Correctifs de santé (branche + pull request)

- **Description** : génération de fichiers d'hygiène (`SECURITY.md`, `CONTRIBUTING.md`, `.gitignore`, `.github/dependabot.yml`, etc.) et proposition via une branche dédiée + PR.
- **Fichier** : [src/lib/health/fixes.ts](src/lib/health/fixes.ts) — `buildFixProposals(snapshot, report)`, `applyFixProposals(...)`.
- **Garanties** : création de branche `skin-studio/health-<base36>` à partir du `commitSha` scanné ; un fichier existant n'est **jamais** écrasé (mode `create` → `skipped`) ; aucun fichier source ni dépendance n'est modifié ; PR ouverte vers la branche par défaut avec un corps explicatif ; si aucun fichier n'est commité, aucune PR n'est ouverte.
- **Contrôles** : rate limit **3/min**, `fixIds` (1–6) revalidés contre les propositions recalculées, rescan rapide juste avant écriture.

### F18 — Internationalisation de l'interface

- **Description** : 9 langues (en, fr, es, de, it, pt, ja, zh, ar avec RTL), détection par cookie puis `Accept-Language`, persistance cookie + `localStorage`, mise à jour de `<html lang dir>`, formats `Intl`.
- **Détail** : [SECTION 15](#section-15--internationalisation-et-accessibilité).

### F19 — Vérificateur de compatibilité README / GitHub Pages

- **Description** : matrice déclarative par thème indiquant, fonctionnalité par fonctionnalité, si elle fonctionne dans un README GitHub ou seulement sur un site Pages statique.
- **Fichier** : [src/lib/themes/compatibility.ts](src/lib/themes/compatibility.ts) — `templateCompatibility(theme)`, `compatibilityLabel`.
- **Lignes** : images/bannières, badges/stats, GIF, CSS custom, CSS 3D, Three.js/WebGL, JavaScript, interactions hover, particules/orbites, `prefers-reduced-motion` — avec valeurs `yes | no | fallback`.
- **Compositions « Pages only »** : `cyber-city`, `orbit`, `glass-depth`, `chrome`, `island` (identité 3D impossible en Markdown).

### F20 — Compte, préférences et déconnexion

- **Description** : affichage du compte, resynchronisation du profil GitHub, préférence « prompt de sync », déconnexion GitHub (suppression du jeton + session) et déconnexion de l'application.
- **Actions** : `syncGithubProfile` (`GET /user` puis mise à jour `User`, `lastSyncedAt`), `syncProfileForm` (wrapper `<form>`), `updateSettings({ autoSync })`, `disconnectGithub` (supprime `GitHubConnection` **et** la session), `logout` (supprime la session, redirige vers `/`).
- **Note** : `autoSync` n'a qu'un effet d'interface — il déclenche l'ouverture du dialogue de publication après un save dans l'éditeur ; aucune publication automatique n'existe.

### Classification des fonctionnalités

| Type | Fonctionnalités |
| --- | --- |
| **Principales** | F1 connexion, F2 éditeur, F3 aperçu/rendu, F7 publication, F8 historique, F10 Theme Studio, F11 import/export, F14 audit, F16 health |
| **Secondaires** | F4 templates, F5 widgets, F6 README builder/IA, F9 marketplace skins, F12 mixer, F13 pages publiques de thème, F15 snapshots, F19 compatibilité, F20 compte |
| **Administratives** | NON TROUVÉ (aucun back-office, aucun rôle) |
| **Automatiques** | Sauvegarde de l'ancien README avant publication ; autosave de thème (client + serveur) ; nettoyage des sessions expirées à la lecture ; purge des buckets de rate limit ; `revalidatePath` après mutation |
| **Expérimentales** | Collection 3D CSS (5 univers, 50 thèmes) et moteur d'animation — explicitement séparés du README et marqués « Pages only » |
| **Partiellement implémentées** | `autoSync` (UI uniquement, pas de publication automatique) ; `LocaleAttributes` (composant jamais monté) ; `AUTH_SECRET` (vérifié mais non utilisé) ; rôles/permissions absents ; pas de pages `error.tsx` |

---

## SECTION 07 — Composants et interface utilisateur

### Composants de design system (`src/components/ui/`)

| Composant | Chemin | Description / props | Variantes | Dépendances |
| --- | --- | --- | --- | --- |
| `Button` | [button.tsx](src/components/ui/button.tsx) | Bouton polymorphique (`asChild`) ; props natives + `variant`, `size` | `primary`, `secondary`, `outline`, `ghost`, `danger`, `success`, `link` × `sm`, `md`, `lg`, `icon` | Radix Slot, CVA, `cn` |
| `Badge` | [badge.tsx](src/components/ui/badge.tsx) | Étiquette inline (`span`) ; `variant` | `default`, `accent`, `success`, `warning`, `danger` | CVA |
| `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` | [card.tsx](src/components/ui/card.tsx) | Conteneurs de carte | — | `cn` |
| `Input`, `Textarea`, `Select` | [input.tsx](src/components/ui/input.tsx) | Champs de formulaire (classe `.input-base`) | — | `cn` |
| `Dialog*` | [dialog.tsx](src/components/ui/dialog.tsx) | Modale accessible Radix (overlay, contenu, header, footer, titre, description, bouton fermer) | — | `@radix-ui/react-dialog`, lucide |
| `Label` | [label.tsx](src/components/ui/label.tsx) | Label uppercase | — | `@radix-ui/react-label` |
| `Switch` | [switch.tsx](src/components/ui/switch.tsx) | Interrupteur | — | `@radix-ui/react-switch` |
| `Tabs*` | [tabs.tsx](src/components/ui/tabs.tsx) | Onglets Radix | — | `@radix-ui/react-tabs` |
| `Skeleton` | [skeleton.tsx](src/components/ui/skeleton.tsx) | Placeholder de chargement (`aria-hidden`) | — | classe `.skeleton` |

### Composants applicatifs — inventaire

| Composant | Chemin | Type | Props principales | État local / hooks | Événements | Dépendances | Utilisé par |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `RootLayout` | [src/app/layout.tsx](src/app/layout.tsx) | RSC | `children` | — | — | `Inter`, `Analytics`, `Toaster`, `I18nProvider`, `SiteFooter`, `JsonLd` | tout |
| `SiteHeader` | [site-header.tsx](src/components/site-header.tsx) | Client | `username?: string \| null` | `open` (menu mobile) | clic menu, changement de langue | i18next, `LanguageSelector`, `Logo` | `/`, `/login` (local), `/docs`, `/s/[slug]`, `/theme/[slug]` |
| `SiteFooter` | [site-footer.tsx](src/components/site-footer.tsx) | RSC async | — | — | — | `getServerI18n`, `getSiteLinks`, `BackToTop` | layout racine (toutes les pages) |
| `GithubPreview` | [github-preview.tsx](src/components/github-preview.tsx) | RSC | `profile`, `readme`, `compact?`, `className?` | — | — | `Markdown`, lucide | dashboard, éditeur, `/s/[slug]`, `LiveDemo` |
| `Markdown` | [markdown.tsx](src/components/markdown.tsx) | RSC | `content`, `className?` | — | — | react-markdown + plugins | aperçus README, versions, brouillons IA, docs |
| `Logo` | [logo.tsx](src/components/logo.tsx) | RSC | `variant: responsive \| horizontal \| icon`, `priority?`, `loading?` | — | — | `next/image` (unoptimized) | header, footer, sidebar, login, 404 |
| `Reveal` | [reveal.tsx](src/components/reveal.tsx) | Client | `children`, `className?`, `delay?` | — | apparition au scroll | framer-motion | landing |
| `LiveDemo` | [live-demo.tsx](src/components/landing/live-demo.tsx) | Client | — | `activeId`, `useMemo` (rendu README) | clic sur un template | `renderReadme`, `GithubPreview` | landing |
| `TemplateThumbnail` | [template-thumbnail.tsx](src/components/template-thumbnail.tsx) | RSC | `template: SkinTemplate`, `className?` | — | — | `techById` | landing, dashboard, `SkinCard` |
| `JsonLd` | [seo/json-ld.tsx](src/components/seo/json-ld.tsx) | RSC | `data: JsonLdObject` | — | — | `serializeJsonLd` | layout, landing, docs |
| `BackToTop` | [footer/back-to-top.tsx](src/components/footer/back-to-top.tsx) | Client | `label: string` | — | clic (scroll smooth ou auto) | `matchMedia` | footer |
| `LanguageSelector` | [i18n/language-selector.tsx](src/components/i18n/language-selector.tsx) | Client | `variant: compact \| settings`, `className?` | `useLocale`, `useTranslation` | `change(locale)` → toast | `LOCALES`, `useLocale` | header, sidebar, login, settings |
| `LocaleAttributes` | [i18n/locale-attributes.tsx](src/components/i18n/locale-attributes.tsx) | Client | — | `useEffect` | — | `config` | **aucune page** (jamais importé) |
| `I18nProvider` | [src/i18n/provider.tsx](src/i18n/provider.tsx) | Client | `initialLocale`, `children` | instance i18next, `locale`, `useTransition` | `setLocale` | i18next + react-i18next | layout racine, layout dashboard |
| `DashboardSidebar` | [dashboard/sidebar.tsx](src/components/dashboard/sidebar.tsx) | Client | — | `open`, `usePathname`, `useTranslation` | navigation, logout (`<form action={logout}>`) | actions `account.ts`, `Logo` | layout dashboard |
| `DashboardTopbar` | [dashboard/topbar.tsx](src/components/dashboard/topbar.tsx) | RSC async | `username`, `avatar`, `name`, `connected` | — | sync profil (`<form>`), menu `<details>`, logout | `syncProfileForm`, `logout` | layout dashboard |
| `SkinEditor` | [editor/skin-editor.tsx](src/components/editor/skin-editor.tsx) | Client | `skin`, `profile`, `stats`, `autoSync?` | `config`, `name`, `description`, `tab`, `mobileView`, `saving`, `applySignal`, `savedSnapshot` | save, onglets, `Ctrl/Cmd+S`, publication | `renderReadme`, `updateSkin`, `ApplyToGithub`, `ColorField`, `ToggleRow`, `AiGeneratorDialog` | `/dashboard/editor/[id]` |
| `ReadmeBuilder` | [editor/readme-builder.tsx](src/components/editor/readme-builder.tsx) | Client | `skins`, `initialSkinId`, `profile` | `selectedId`, `markdown`, `savedMarkdown`, `pending`, `mobileView`, `textareaRef` | insertion de snippets, changement de skin, save | `updateSkin`, `Tabs`, `AiGeneratorDialog`, `GithubPreview` | `/dashboard/readme-builder` |
| `AiGeneratorDialog` | [editor/ai-generator-dialog.tsx](src/components/editor/ai-generator-dialog.tsx) | Client | `onGenerated(markdown)`, `context?` | `open`, `role`, `skills`, `highlights`, `tone`, `pending`, `error`, `draft` | submit → `POST /api/ai/readme`, « Use this draft » | `Dialog`, `Markdown` | `SkinEditor`, `ReadmeBuilder` |
| `Field`/`ColorField`/`ToggleRow`/`PanelSection` | [editor/fields.tsx](src/components/editor/fields.tsx) | Client | label/hint/value/onChange… | — | — | `Label`, `Switch` | éditeurs |
| `ApplyToGithub` | [dashboard/apply-to-github.tsx](src/components/dashboard/apply-to-github.tsx) | Client | `skinId`, `label?`, `size?`, `variant?`, `className?`, `iconOnly?`, `disabled?`, `openSignal?` | `open`, `loading`, `error`, `preview`, `createRepo`, `acknowledged`, `applying`, `result`, `showRaw` | `loadPreview`, `apply`, copie d'URL | `prepareDeployment`, `applyDeployment`, `Dialog`, `Markdown` | dashboard, `SkinCard`, `SkinEditor` |
| `NewSkinButton` | [dashboard/new-skin-button.tsx](src/components/dashboard/new-skin-button.tsx) | Client | `variant?`, `size?`, `label?`, `defaultTemplate?` | `open`, `name`, `templateId`, `pending`, `error` | `submit` → `createSkin` puis navigation éditeur | `Dialog`, `createSkin` | dashboard, skins, templates |
| `SkinCard` | [dashboard/skin-card.tsx](src/components/dashboard/skin-card.tsx) | Client | `skin: SkinRecord` | `pending`, `menuOpen` | activer, dupliquer, visibilité, supprimer, publier | `deleteSkin`, `duplicateSkin`, `setActiveSkin`, `setSkinVisibility`, `ApplyToGithub` | `/dashboard/skins` |
| `TemplateCard` | [dashboard/template-card.tsx](src/components/dashboard/template-card.tsx) | Client | `template: SkinTemplate` | `previewOpen` | aperçu en modale, création | `NewSkinButton`, `TemplateThumbnail` | `/dashboard/templates` |
| `MarketplaceCard` | [dashboard/marketplace-card.tsx](src/components/dashboard/marketplace-card.tsx) | Client | `skin: MarketplaceSkin` | `liked`, `likes`, `likePending`, `installPending` | `like()`, `install()` | `toggleSkinLike`, `installSkin` | `/dashboard/marketplace` |
| `WidgetToggle` | [dashboard/widget-toggle.tsx](src/components/dashboard/widget-toggle.tsx) | Client | `skinId`, `widgetId`, `enabled` | `checked`, `pending` | toggle → `setWidgetEnabled` | `Switch` | `/dashboard/widgets` |
| `VersionRow` | [dashboard/version-row.tsx](src/components/dashboard/version-row.tsx) | Client | `id`, `skinName`, `skinId`, `version`, `createdAt`, `message`, `content` | `open`, `pending` | voir, restaurer (`window.confirm`) | `restoreVersion`, `Markdown` | `/dashboard/deployments` |
| `AutoSyncForm` | [dashboard/auto-sync-form.tsx](src/components/dashboard/auto-sync-form.tsx) | Client | `initial: boolean` | `enabled`, `pending` | save → `updateSettings` | `Switch` | `/dashboard/settings` |
| `DisconnectButton` | [dashboard/disconnect-button.tsx](src/components/dashboard/disconnect-button.tsx) | Client | `label?` | `pending` | clic confirmé → `disconnectGithub` | — | settings, integration |
| `InstallSkinButton` | [public/install-skin-button.tsx](src/components/public/install-skin-button.tsx) | Client | `skinId` | `pending` | `install()` | `installSkin` | `/s/[slug]` |
| `ThemeBuilder` | [themes/theme-builder.tsx](src/components/themes/theme-builder.tsx) | Client | `initialDocument`, `themeId`, `versions`, `compareOptions`, `activeSkinId`, `starterSource?` | thème, `past`/`future`, `tab`, `syncedJson`, `status`, `jsonText`, `draftAvailable`, `compareSource`, états de publication | undo/redo, save/version, apply, import JSON, download, publish GitHub, restore | `saveTheme`, `createTheme`, `applyTheme`, `restoreThemeVersion`, `publishThemeToGithub`, `themeExportUrl` | `/dashboard/themes/new`, `/dashboard/themes/[id]` |
| `ThemeLibraryCard` | [themes/theme-library-card.tsx](src/components/themes/theme-library-card.tsx) | Client | `item: LibraryThemeItem`, `activeSkinId: string \| null` | `previewOpen`, `menuOpen`, `pending` | dupliquer, appliquer, défaut, favori, visibilité, export, supprimer, publier | actions `themes.ts`, `ThemeThumbnail`, `ThemePreviewDialog` | `/dashboard/themes` |
| `CommunityThemeCard` | [themes/community-theme-card.tsx](src/components/themes/community-theme-card.tsx) | Client | `item: CommunityThemeItem` | `previewOpen`, `liked`, `likes`, `pending` | install (`duplicateTheme`), like, aperçu, lien public | `toggleThemeLike` | `/dashboard/themes?tab=community` |
| `ThemePublicActions` | [themes/theme-public-actions.tsx](src/components/themes/theme-public-actions.tsx) | Client | `themeId`, `slug`, `isOwn`, `initialLiked`, `initialLikes`, `initialRating`, `initialRatingCount`, `myRating`, `signedIn`, `activeSkinId` | `liked`, `likes`, `rating`, `ratingCount`, `mine`, `pending` | like, note 1–5, import, appliquer, export | `toggleThemeLike`, `rateTheme`, `duplicateTheme`, `applyTheme`, `themeExportUrl` | `/theme/[slug]` |
| `ThemeImporter` | [themes/theme-importer.tsx](src/components/themes/theme-importer.tsx) | Client | — | `mode`, `preview`, `error`, `loading`, `importing`, `url`, `repository`, `path`, `branch`, `fileName` | fichier/ZIP, fetch URL, fetch GitHub, import | `previewRemoteTheme`, `importTheme`, `parseThemeDocument`, JSZip | `/dashboard/themes/import` |
| `ThemeMixer` | [themes/theme-mixer.tsx](src/components/themes/theme-mixer.tsx) | Client | `bases: MixerBase[]` | `baseSource`, `paletteId`, `styleId`, `backgroundId`, `motionId`, `useTransition` | changement de couche, « Surprise me », sauvegarde | `mixTheme`, `randomMixIds`, `createTheme` | `/dashboard/themes/mixer` |
| `ThemePreview` | [themes/theme-preview.tsx](src/components/themes/theme-preview.tsx) | RSC | `theme`, `className?`, `compact?` | — | — | `themePreviewConfig`, `renderReadme`, `buildPreviewCss`, `isLightTheme` | cartes, dialog, page publique |
| `ThemePreviewDialog` | [themes/theme-preview-dialog.tsx](src/components/themes/theme-preview-dialog.tsx) | Client | `open`, `onOpenChange`, `theme`, `name`, `description?`, `footer?` | — | — | `Dialog`, `ThemePreview` | cartes de thème |
| `ThemeSitePreview` | [themes/theme-site-preview.tsx](src/components/themes/theme-site-preview.tsx) | Client | `standalone`, `label`, `className?` | `device`, `reloadKey` | bascule desktop/mobile | iframe `srcDoc`, sandbox | `/theme/[slug]` |
| `ThemeThumbnail` | [themes/theme-thumbnail.tsx](src/components/themes/theme-thumbnail.tsx) | RSC | `theme`, `className?` | — | — | CSS calculé par composition (scènes 3D) | cartes de thème |
| `ProfileAuditDashboard` | [audit/profile-audit.tsx](src/components/audit/profile-audit.tsx) | Client | `username`, `connected`, `scopes`, `initialSnapshots` | `pending` (+`useTransition`), `positioning`, `report`, `auditId`, `error`, `bioChoice`, `styleId`, `selectedProjects`, `preview`, `applyReadme`, `confirmOpen`, `applying`, `result`, `snapshots` | `run()`, `generate()`, `apply()`, `restore(id)` | actions `audit.ts`, `Markdown` | `/dashboard/audit` |
| `ProjectHealthDashboard` | [health/project-health.tsx](src/components/health/project-health.tsx) | Client | `connected: boolean` | `repos`, `loadingRepos`, `repoKey`, `mode`, `scanning`, `report`, `proposals`, `history`, `auditId`, `error`, filtres, `active`, `selectedFixes`, `applying`, `applyResult`, `showChecks`, `previewFix` | `scan()`, `applyFixes()`, `exportMarkdown()`, filtres | actions `health.ts` | `/dashboard/project-health` |

### Composants réutilisables vs spécifiques

| Catégorie | Composants |
| --- | --- |
| Réutilisables transverses | `Button`, `Badge`, `Card*`, `Dialog*`, `Input/Textarea/Select`, `Label`, `Switch`, `Tabs*`, `Skeleton`, `Logo`, `Reveal`, `Markdown`, `GithubPreview`, `Field/ColorField/ToggleRow/PanelSection` |
| Spécifiques métier | `SkinEditor`, `ApplyToGithub`, `ThemeBuilder`, `ThemeMixer`, `ThemeImporter`, `ProfileAuditDashboard`, `ProjectHealthDashboard` |
| Layouts | `RootLayout` (public), `DashboardLayout` (sidebar + topbar, `force-dynamic`), `loading.tsx` du dashboard |
| Modales | `Dialog*` (Radix) : création de skin, publication GitHub, aperçu de template, générateur IA, aperçu de thème, confirmation d'application d'audit |
| Formulaires | `NewSkinButton`, `AutoSyncForm`, `WidgetToggle`, `AiGeneratorDialog`, formulaires de recherche marketplace/thèmes, `CssVariableForm` (builder) |
| Tableaux | Journal de déploiements, matrice de compatibilité, tableaux de findings (audit et health), éventail de variations |
| Menus | `<details>` maison (topbar, cartes de skin/thème) ; `<select>` natif pour la langue |
| Notifications | `sonner` (`Toaster` global, `toast.success`/`toast.error`) |
| Chargement | `Skeleton`, `loading.tsx`, états `pending` avec `Loader2` animé |
| Erreurs | Blocs texte (pas de composant d'erreur dédié), `role="alert"` sur le login |

### Design System

#### Palette (Tailwind)

| Token | Valeur | Usage |
| --- | --- | --- |
| `background` | `#09090B` | Fond global |
| `surface` | `#121216` | Surfaces secondaires |
| `card` | `#18181B` | Cartes |
| `border` | `#27272A` | Bordures |
| `foreground` | `#FAFAFA` | Texte principal |
| `muted` | `#A1A1AA` | Texte secondaire |
| `accent` (`DEFAULT` / `foreground` / `soft`) | `#7C5CFC` / `#FFFFFF` / `#2A2440` | Actions, focus, accents |
| `blue` (`DEFAULT` / `soft`) | `#3B82F6` / `#16233D` | Dégradés, highlights |
| `success` | `#22C55E` | États positifs |
| `danger` | `#EF4444` | Erreurs, zone de danger |

Valeurs codées en dur complémentaires : bouton primaire `#6D4AEB` (hover `#5E3ED6`), surfaces `#0B0B0E`, `#0E0E11`, `#131317`, `#1C1C21`, `#232329`, texte tertiaire `#7A7A85`, `#8E8E98`, `#52525B`, aperçu GitHub `#0D1117` / `#161B22` / `#30363D` / `#E6EDF3` / `#8B949E`.

#### Typographie

- Police : **Inter** via `next/font/google`, variable CSS `--font-inter`, `display: swap` ; `font-feature-settings: "cv02", "cv03", "cv04", "cv11"`.
- Mono : `ui-monospace, SFMono-Regular, Menlo, monospace` (classe Tailwind `font-mono`).
- Styles de thème de page : titres `font-semibold tracking-tight`, tailles `2xl` → `7xl` sur la landing, corps `text-sm text-muted`.
- Le format de thème expose aussi des tokens typographiques (famille, poids 300–900, tailles, `letterSpacing`, `lineHeight`) — **aperçu uniquement** (GitHub n'autorise pas de CSS custom).

#### Variables CSS et utilitaires

- `globals.css` : `color-scheme: dark`, `scroll-behavior: smooth` (désactivé sous `prefers-reduced-motion`), `::selection`, `:focus-visible` (`2px solid #7c5cfc`), scrollbars custom.
- Classes composant : `.container-page` (`max-w-7xl`, padding responsive), `.panel`, `.grid-bg`, `.glow`, `.skeleton` (+ animation shimmer), `.card-hover`, `.input-base`, `.markdown-body` (rendu type GitHub), `.theme-scope` (surcharge par variables `--th-*`).
- Le thème du produit est **dark-first** (`:root { color-scheme: dark }`) ; Tailwind déclare `darkMode: "class"` mais aucune bascule de thème produit n'est implémentée (NON TROUVÉ).

#### Thèmes

Deux notions distinctes :

1. **Thème du produit** : palette fixe sombre (ci-dessus).
2. **Thème de profil** (objet métier) : `ThemeDocument` avec 15 couleurs, typographie, composants, bannière, widgets, animations, layout, CSS variables — stocké en JSON et exporté.

#### Responsive

- Points de rupture Tailwind standard (`sm` 640, `md` 768, `lg` 1024, `xl` 1280).
- Dashboard : sidebar fixe `248px` à partir de `lg`, sinon barre mobile + panneau coulissant.
- Éditeurs : bascule « Editor / Preview » sur mobile (`mobileView`).
- Page de thème : grille `xl:grid-cols-[minmax(0,1fr)_340px]` ; aperçu Pages desktop/mobile.
- Directions logiques (`ps-`, `pe-`, `start-`, `end-`) pour compatibilité RTL.

#### Animations

- Tailwind keyframes : `fade-up`, `shimmer`, `float`, `pulse-ring` avec timings déclarés dans [tailwind.config.ts](tailwind.config.ts).
- `framer-motion` pour `Reveal` (opacity + translateY, `once: true`, marge `-60px`).
- Moteur d'animation des thèmes : `resolveAnimations` / `buildAnimationCss` / `buildPreviewCss` (CSS only, garde `prefers-reduced-motion`, preset `none` pour un rendu statique).

#### Icônes

`lucide-react` partout, plus une icône GitHub maison (`src/components/icons/github-icon.tsx`) et l'icône « Layers » dessinée en SVG dans la sidebar. Les logos du produit sont des PNG (`public/branding`).

---

## SECTION 08 — Backend et services

### Nature du backend

Il n'existe **aucun serveur HTTP séparé**. Le backend est composé de :

1. **4 Route Handlers** (`src/app/api/**/route.ts`) exécutés en runtime `nodejs` avec `dynamic = "force-dynamic"`.
2. **6 fichiers de Server Actions** (`"use server"`) appelés directement par les composants client.
3. **1 middleware Edge** ([src/middleware.ts](src/middleware.ts)).
4. **La couche lib d'infrastructure** (`src/lib/*`).

Il n'y a : ni controller classique, ni repository pattern, ni job queue, ni cron, ni webhook entrant, ni fonction serverless dédiée.

### Middleware

| Élément | Détail |
| --- | --- |
| Fichier | [src/middleware.ts](src/middleware.ts) |
| Matcher | `["/dashboard/:path*"]` |
| Logique | Si le chemin commence par `/dashboard` et que le cookie `gss_session` n'est pas au format attendu (`/^[A-Za-z0-9_-]{43}$/`), redirection vers `/login?next=<pathname>` |
| Portée | Vérification **de format uniquement** : aucune requête base, donc un cookie bien formé mais expiré passe le middleware puis est rejeté par `getCurrentUser()` |

### Server Actions — signatures et responsabilités

#### [src/server/actions/skins.ts](src/server/actions/skins.ts)

| Export | Signature | Rôle | Validation | Autorisation |
| --- | --- | --- | --- | --- |
| `ActionResult<T>` | type | `{ ok: true, data? } \| { ok: false, error, fieldErrors? }` | — | — |
| `createSkin` | `(input: unknown) => ActionResult<{ id }>` | Crée un skin (template ou défaut), premier skin actif | Zod `createSkinSchema` | `requireUser` |
| `updateSkin` | `(input: unknown) => ActionResult` | Met à jour nom, description, config | Zod + `skinConfigSchema` | `requireUser` + `findFirst({ id, userId })` |
| `setActiveSkin` | `(skinId: string)` | Transaction : désactive tous puis active un | — | ownership |
| `duplicateSkin` | `(skinId)` | Copie config + slug aléatoire | — | ownership |
| `deleteSkin` | `(skinId)` | `deleteMany({ id, userId })` | — | ownership (count === 0 → erreur) |
| `setSkinVisibility` | `(skinId, isPublic)` | Rend public/privé | — | ownership |
| `toggleSkinLike` | `(skinId)` | Ajoute/retire un `SkinLike` (skin public requis) | — | `isPublic: true` |
| `setWidgetEnabled` | `(skinId, widgetId, enabled)` | Fusionne un widget dans la config | `z.enum` des 7 widgets | ownership |
| `installSkin` | `(skinId)` | Copie un skin public dans la bibliothèque, `installs + 1` | — | `isPublic` + refus si déjà propriétaire |

Toutes les actions appellent `revalidatePath` sur les pages concernées et convertissent `"UNAUTHENTICATED"` en message « session expirée ».

#### [src/server/actions/themes.ts](src/server/actions/themes.ts)

| Export | Signature | Rôle | Notes |
| --- | --- | --- | --- |
| `createTheme` | `({ document, source? }) => ActionResult<{ id }>` | Crée un thème + snapshot initial | `isDefault` si premier thème |
| `saveTheme` | `({ id, document, createVersion, message? })` | Autosave / save versionné | `bumpPatch` si version inchangée |
| `duplicateTheme` | `(source)` | Copie d'un thème perso, intégré (`builtin:`) ou public | `installs + 1` sur la source |
| `deleteTheme` | `(themeId)` | Suppression | ownership |
| `setDefaultTheme` | `(themeId)` | Défaut unique (transaction) | ownership |
| `toggleThemeFavorite` | `(themeId)` | Favori personnel | ownership |
| `setThemeVisibility` | `(themeId, isPublic)` | Publication communautaire | ownership |
| `importTheme` | `({ document, source? })` | Import validé + snapshot | `parseThemeDocument` |
| `previewRemoteTheme` | `({kind:"url"\|\"github\", ...})` | Fetch distant sans persistance | rate limit 10/min |
| `restoreThemeVersion` | `(versionId)` | Restaure un snapshot en nouvelle version | ownership |
| `applyTheme` | `({ source, skinId? })` | Applique la présentation à un skin existant ou crée un skin | `applyThemeToSkinConfig` / `themeToSkinConfig` |
| `toggleThemeLike` | `(themeId)` | Like (thème public) | — |
| `rateTheme` | `(themeId, value)` | Note 1–5 (`upsert`) | entier 1..5 |
| `publishThemeToGithub` | `(themeId, repoName?)` | Crée/met à jour dépôt + `theme.json` | rate limit 5/min, scope `public_repo`/`repo` |

#### [src/server/actions/deploy.ts](src/server/actions/deploy.ts)

| Export | Signature | Rôle |
| --- | --- | --- |
| `DeploymentPreview` | type | repository, repoUrl, repoExists, repoPrivate, branch, currentReadme, nextReadme, sha, diff |
| `prepareDeployment` | `(skinId) => ActionResult<DeploymentPreview>` | Lecture GitHub + rendu + diff, sans écriture |
| `applyDeployment` | `(input: unknown) => ActionResult<ApplyResult>` | Commit + sauvegardes + journalisation (rate limit 10/min) |
| `restoreVersion` | `(versionId)` | Réapplique config + README au skin (pas de publication) |
| `deleteVersion` | `(versionId)` | Supprime un snapshot propriétaire |

#### [src/server/actions/account.ts](src/server/actions/account.ts)

| Export | Signature | Rôle |
| --- | --- | --- |
| `syncGithubProfile` | `() => ActionResult<{ username }>` | `GET /user` puis mise à jour du `User` |
| `syncProfileForm` | `() => Promise<void>` | Wrapper pour `<form action={…}>` (les actions de formulaire ne doivent rien retourner) |
| `updateSettings` | `(input) => ActionResult` | `{ autoSync: boolean }` |
| `disconnectGithub` | `() => ActionResult` | Supprime la connexion **et** la session |
| `logout` | `() => Promise<never>` | Détruit la session puis `redirect("/")` |

#### [src/server/actions/audit.ts](src/server/actions/audit.ts)

| Export | Signature | Rôle |
| --- | --- | --- |
| `runProfileAudit` | `(positioningInput?) => ActionResult<{ auditId, report }>` | Collecte + analyse + `ProfileAudit` (6/min) |
| `generateAuditReadme` | `({ auditId, styleId, projects })` | Génère le Markdown depuis un audit stocké |
| `applyAuditChanges` | `({ auditId, bio?, applyReadme?, styleId?, projects? })` | Snapshots + `PATCH /user` + `PUT` README (5/min) |
| `listProfileSnapshots` | `()` | 20 derniers snapshots |
| `restoreProfileSnapshot` | `(snapshotId)` | Restaure bio ou README, marque `restoredAt` |

#### [src/server/actions/health.ts](src/server/actions/health.ts)

| Export | Signature | Rôle |
| --- | --- | --- |
| `listAuditableRepositories` | `() => ActionResult<RepoOption[]>` | 100 dépôts les plus récents |
| `scanRepositoryHealth` | `({ owner, repo, mode })` | Snapshot + OSV + scan + propositions + `RepoAudit` (4/min) |
| `applyHealthFixes` | `({ owner, repo, fixIds })` | Branche + fichiers + PR (3/min) |
| `listRepoAudits` | `(owner, repo)` | 10 derniers audits du dépôt |
| `exportHealthReport` | `(auditId)` | Markdown + nom de fichier |

### Gestion des erreurs

| Niveau | Mécanisme |
| --- | --- |
| Actions | `try/catch` global par action, retour `{ ok: false, error }`, `console.error` côté serveur |
| GitHub | `GithubApiError` avec mapping HTTP → message utilisateur (401, 403, 404, 409, 422, ≥500) dans [src/lib/github.ts](src/lib/github.ts) |
| Base de données | Messages natifs jamais renvoyés au client (`"The operation failed. Please retry."`) |
| OAuth | Redirection `/login?error=<code>` + `console.error` |
| API IA | Codes 400/401/413/422/429/502/503 avec message explicite |
| Export | 403/404/422/429 JSON |
| UI | `toast.error` (sonner), blocs `role="alert"`, `error` local |
| Session | Sessions expirées supprimées à la lecture ; cookie invalide ignoré |

### Validation des entrées

| Entrée | Schéma |
| --- | --- |
| Création de skin | `createSkinSchema` (nom 1–80, description ≤ 300, templateId ≤ 80) |
| Mise à jour de skin | `updateSkinSchema` + `skinConfigSchema` complet |
| Widget | `z.enum([...7 ids])` |
| Thème | `parseThemeDocument` (migration + Zod + limite 200 KB) |
| Import distant | `remoteImportSchema` (union discriminée url/github) |
| Déploiement | `applySchema` avec `confirmed: z.literal(true)` |
| Import IA | `requestSchema` (role 2–120, skills 2–500, highlights ≤ 1000, tone enum) |
| Audit | `z.string().max(160)`, `readmeRequestSchema`, `applySchema` |
| Health | `scanRequestSchema`, `applyRequestSchema` (fixIds 1–6), owner/repo ≤ 100 |
| Redirection | `safeNextPath` |

### Jobs, crons, webhooks

| Élément | Statut |
| --- | --- |
| Cron jobs | NON TROUVÉ |
| File d'attente / workers | NON TROUVÉ (les opérations longues sont synchrones dans la requête) |
| Webhooks entrants | NON TROUVÉ |
| Webhooks sortants | NON TROUVÉ (GitHub n'est pas notifié par webhook) |
| Tâches planifiées | Seul `revalidate = 3600` sur le sitemap (régénération ISR) |

---

## SECTION 09 — API et intégrations externes

### API interne — endpoints

#### `GET /api/auth/github`

| Élément | Valeur |
| --- | --- |
| Fichier | [src/app/api/auth/github/route.ts](src/app/api/auth/github/route.ts) |
| Query params | `next` (chemin interne optionnel) |
| Auth | Publique |
| Effets | Pose 3 cookies (`gss_oauth_state`, `gss_oauth_verifier`, `gss_oauth_next`), `Cache-Control: no-store`, redirection vers GitHub |
| Erreurs | Redirection `/login?error=oauth_not_configured` ou `?error=rate_limited` |
| Rate limit | 30 requêtes/min par IP (`clientIp`) |

#### `GET /api/auth/github/callback`

| Élément | Valeur |
| --- | --- |
| Fichier | [src/app/api/auth/github/callback/route.ts](src/app/api/auth/github/callback/route.ts) |
| Query params | `code`, `state`, `error` |
| Validation | state cookie === state reçu (`safeEqual`), `code` présent, verifier présent |
| Effets | Échange du code, upsert `User`, upsert `GitHubConnection` (jeton chiffré), `Session` créée, cookies OAuth supprimés, redirection |
| Erreurs | `/login?error=access_denied\|missing_code\|invalid_state\|oauth_failed` |

#### `POST /api/ai/readme`

| Élément | Valeur |
| --- | --- |
| Fichier | [src/app/api/ai/readme/route.ts](src/app/api/ai/readme/route.ts) |
| Body | `{ role: string, skills: string, highlights?: string, tone: "professional"\|"friendly"\|"concise"\|"playful" }` |
| Headers | `Content-Type: application/json` ; `content-length` ≤ 16 384 |
| Auth | Session obligatoire |
| Rate limit | 5/min par utilisateur, en-tête `Retry-After` |
| Succès | `200 { markdown: string }` |
| Erreurs | `401` non connecté, `413` corps trop gros, `400` JSON invalide, `422` validation, `429` limite, `502` modèle vide/indisponible, `503 { code: "AI_NOT_CONFIGURED" }` |

#### `GET /api/themes/[id]/export`

| Élément | Valeur |
| --- | --- |
| Fichier | [src/app/api/themes/[id]/export/route.ts](src/app/api/themes/[id]/export/route.ts) |
| Params | `id` = `<cuid>` ou `builtin:<slug>` |
| Query | `format=zip\|json` (défaut json) |
| Auth | Thème public → anonyme ; thème privé → propriétaire uniquement |
| Effets | `downloads + 1` si thème en base ; `Content-Disposition: attachment` ; `Cache-Control: private, no-store` |
| Erreurs | `403` privé, `404` introuvable, `422` document invalide, `429` rate limit (60/min par IP) |

### API externes consommées

| Fournisseur | Fonction utilisée | Objectif | Fichiers | Données échangées | Sens |
| --- | --- | --- | --- | --- | --- |
| GitHub — OAuth | `GET /login/oauth/authorize`, `POST /login/oauth/access_token` | Connexion, obtention du jeton | [src/lib/github.ts](src/lib/github.ts) | `client_id`, `client_secret`, `code`, `code_verifier`, `state`, `scope` | Sortant |
| GitHub — REST | `GET /user`, `GET /user/emails`, `PATCH /user` | Profil, email vérifié, mise à jour de bio | [src/lib/github.ts](src/lib/github.ts) | JSON profil | Bidirectionnel |
| GitHub — REST | `GET /users/:login/repos`, `GET /repos/:o/:r/readme`, `/releases` | Audit | [src/lib/audit/fetch.ts](src/lib/audit/fetch.ts) | Métadonnées dépôts | Entrant |
| GitHub — REST | `GET /repos/:u/:u`, `GET/PUT /repos/:u/:u/contents/README.md`, `GET /commits` | Publication du profil | [src/lib/github.ts](src/lib/github.ts) | Markdown base64 + SHA | Bidirectionnel |
| GitHub — REST | `GET /user/repos`, `GET /repos/:o/:r`, `/commits`, `/git/trees/:sha?recursive=1`, `/contents/*` | Scan de dépôt | [src/lib/health/fetch.ts](src/lib/health/fetch.ts) | Arbre + contenus | Entrant |
| GitHub — REST | `POST /repos/:o/:r/git/refs`, `PUT /contents/*`, `POST /pulls` | Correctifs + PR | [src/lib/health/fixes.ts](src/lib/health/fixes.ts) | Fichiers + PR | Sortant |
| GitHub — raw | `GET raw.githubusercontent.com/:owner/:repo/:ref/:path` | Import de thème depuis un dépôt | [src/lib/themes/io.ts](src/lib/themes/io.ts) | JSON de thème | Entrant |
| Z.ai (compatible OpenAI) | `POST {ZAI_API_BASE}/chat/completions` | Génération de README | [src/lib/ai.ts](src/lib/ai.ts) | messages système/utilisateur, `temperature 0.6` | Sortant |
| OSV.dev | `POST https://api.osv.dev/v1/querybatch` | Vulnérabilités des dépendances | [src/lib/health/osv.ts](src/lib/health/osv.ts) | lots de paquets/versions (max 80) | Sortant |
| shields.io | Badges dynamiques dans les README générés | Rendu de badges | [src/lib/skin/render.ts](src/lib/skin/render.ts) | Query string (label, couleur, logo) | Navigateur → service |
| github-readme-stats / streak-stats / trophy / activity-graph | Cartes de statistiques | Widgets du README | [src/lib/skin/render.ts](src/lib/skin/render.ts) | Query string | Navigateur → service |
| komarev.com/ghpvc | Compteur de vues | Widget visiteurs | [src/lib/skin/render.ts](src/lib/skin/render.ts) | Query string | Navigateur → service |
| capsule-render.vercel.app | Bannière SVG | En-tête du README | [src/lib/skin/render.ts](src/lib/skin/render.ts) | Query string | Navigateur → service |
| readme-typing-svg.demolab.com | Animation de texte | Lignes de typing | [src/lib/skin/render.ts](src/lib/skin/render.ts) | Query string | Navigateur → service |
| Vercel Analytics | Script client | Mesure d'audience | [src/app/layout.tsx](src/app/layout.tsx) | Événements de page | Navigateur → Vercel |

### Intégrations absentes

| Catégorie | Statut |
| --- | --- |
| Paiement / abonnement | NON TROUVÉ (aucun Stripe/Paddle ; le bouton « Buy Me a Coffee » est un simple lien externe conditionnel) |
| Email transactionnel | NON TROUVÉ |
| Stockage d'objets (S3, R2) | NON TROUVÉ (les assets de thème restent des URL HTTPS ou des data-URI) |
| OAuth autre que GitHub | NON TROUVÉ |
| Analytics produit autre que Vercel | NON TROUVÉ |
| Monitoring d'erreurs | NON TROUVÉ |
| CAPTCHA | NON TROUVÉ |

---

## SECTION 10 — Base de données et modèle de données

### SGBD et configuration

| Élément | Valeur |
| --- | --- |
| SGBD | PostgreSQL (`datasource db { provider = "postgresql" }`) |
| ORM | Prisma 7.10.1 |
| Générateur | `prisma-client` → sortie `src/generated/prisma` (client TypeScript généré, ignoré par Git) |
| URL CLI | `process.env.DATABASE_URL ?? ""` via [prisma.config.ts](prisma.config.ts) (volontairement vide pour que `generate` fonctionne sans base) |
| Connexion runtime | `PrismaPg({ connectionString: env.databaseUrl })` dans [src/lib/db.ts](src/lib/db.ts) |
| Singleton | Mis en cache sur `globalThis` hors production pour éviter la multiplication des connexions en HMR |
| Journalisation | `["error","warn"]` en développement, `["error"]` sinon |
| Migrations | `prisma/migrations` (`0_init`, `1_indexes`) → `prisma migrate deploy` (`npm run db:deploy`) |
| Seeds | NON TROUVÉ (aucun `prisma/seed.ts`, aucune commande `db seed`) |
| Triggers / fonctions SQL / vues / RLS | NON TROUVÉ (toute la logique est applicative) |

### Modèles (14)

#### `User`

| Champ | Type | Attributs |
| --- | --- | --- |
| `id` | String | `@id @default(cuid())` |
| `githubId` | Int | `@unique` |
| `username` | String | `@unique` |
| `email`, `name`, `avatar`, `bio`, `location`, `blog`, `company`, `twitter` | String? | nullable |
| `followers`, `following`, `publicRepos` | Int | `@default(0)` |
| `autoSync` | Boolean | `@default(false)` |
| `createdAt` / `updatedAt` | DateTime | `now()` / `@updatedAt` |
| `lastSyncedAt` | DateTime? | nullable |

Relations : `connection` (1–1), `skins`, `sessions`, `deployments`, `likes`, `versions`, `themes`, `themeVersions`, `themeLikes`, `themeRatings`, `audits`, `snapshots`, `repoAudits`.

#### `GitHubConnection`

| Champ | Type | Attributs |
| --- | --- | --- |
| `id` | String | `@id @default(cuid())` |
| `userId` | String | `@unique` |
| `encryptedAccessToken` | String | AES-256-GCM (`iv.tag.ciphertext`, base64url) |
| `scopes` | String | scopes séparés par espace |
| `githubLogin` | String | login au moment de la connexion |
| `connectedAt` / `updatedAt` | DateTime | — |

Relation : `user` (`onDelete: Cascade`).

#### `Session`

| Champ | Type | Attributs |
| --- | --- | --- |
| `id` | String | `@id @default(cuid())` |
| `token` | String | `@unique` (43 caractères base64url) |
| `userId` | String | `@@index([userId])` |
| `expiresAt` | DateTime | TTL 30 jours |
| `createdAt` | DateTime | `now()` |

#### `Skin`

| Champ | Type | Attributs |
| --- | --- | --- |
| `id` | String | `@id @default(cuid())` |
| `userId` | String | `@@index([userId])` |
| `name` / `description` / `templateId` | String / String? / String? | — |
| `colors` | Json | duplicat de `configuration.theme` |
| `configuration` | Json | `SkinConfig` validé |
| `readme` | String | `@default("")` — dernier README publié |
| `isActive` / `isPublic` | Boolean | `@default(false)` ; `@@index([isPublic])` |
| `slug` | String | `@unique @default(cuid())` |
| `installs` | Int | `@default(0)` |
| `createdAt` / `updatedAt` | DateTime | — |

#### `SkinVersion`

`id`, `skinId` (`@@index`), `userId`, `content` (README précédent), `config` (Json?), `version` (Int), `message` (String?), `createdAt`.
Contrainte : `@@unique([skinId, version])` ; relations `skin` et `user` en `Cascade`.

#### `Deployment`

`id`, `skinId` (String?, `onDelete: SetNull`), `userId` (`@@index`), `repository`, `commitSha` (String?), `status` (String, défaut `"pending"` ; valeurs écrites : `success` / `failed`), `error` (String?), `createdAt`, `deployedAt` (DateTime?).

#### `Theme`

| Champ | Type | Attributs |
| --- | --- | --- |
| `id` | String | `@id @default(cuid())` |
| `userId` | String | `@@index([userId])` |
| `name`, `description` | String / String? | — |
| `category` | String | défaut `"custom"` |
| `tags` | String[] | `@default([])` |
| `slug` | String | `@unique @default(cuid())` |
| `document` | Json | `ThemeDocument` complet |
| `colors` | Json | duplicat de `document.colors` |
| `version` | String | défaut `"1.0.0"` |
| `isPublic`, `isDefault`, `isFavorite` | Boolean | `@default(false)` ; `@@index([isPublic])` |
| `installs`, `downloads` | Int | `@default(0)` |
| `source` | String? | `builtin:<slug>`, `theme:<id>`, `import`, URL… |
| `createdAt` / `updatedAt` | DateTime | — |

#### `ThemeVersion`

`id`, `themeId` (`@@index`), `userId`, `snapshot` (Json), `version` (String), `message` (String?), `createdAt`. Pas d'unicité sur `(themeId, version)` : l'historique est chronologique.

#### `ThemeLike` / `ThemeRating`

- `ThemeLike` : `@@unique([themeId, userId])`, `@@index([themeId])`.
- `ThemeRating` : `value` (Int, défaut 5), `@@unique([themeId, userId])`, `@@index([themeId])`, `updatedAt`.

#### `SkinLike`

`skinId`, `userId`, `createdAt`, `@@unique([skinId, userId])`, `@@index([skinId])`.

#### `ProfileAudit`

`id`, `userId`, `score` (Int), `report` (Json), `input` (Json — données GitHub conservées pour régénérer un README), `createdAt` ; `@@index([userId, createdAt])`.

#### `RepoAudit`

`id`, `userId`, `owner`, `name`, `commitSha`, `mode` (`quick`/`full`), `overall` (Int?), `coverage` (Int), `findings` (Int), `report` (Json), `createdAt` ; `@@index([userId, owner, name, createdAt])`.

#### `ProfileSnapshot`

`id`, `userId`, `kind` (`profile` / `readme`), `payload` (Json), `createdAt`, `restoredAt` (DateTime?) ; `@@index([userId, createdAt])`.

### Index, clés et contraintes

| Table | Clés primaires | Clés étrangères | Uniques | Index | Cascade |
| --- | --- | --- | --- | --- | --- |
| `User` | `id` | — | `githubId`, `username` | — | — |
| `GitHubConnection` | `id` | `userId → User.id` | `userId` | — | Cascade |
| `Session` | `id` | `userId → User.id` | `token` | `userId` | Cascade |
| `Skin` | `id` | `userId → User.id` | `slug` | `userId`, `isPublic` | Cascade |
| `SkinVersion` | `id` | `skinId → Skin.id`, `userId → User.id` | `(skinId, version)` | `skinId` | Cascade |
| `Deployment` | `id` | `skinId → Skin.id` (SetNull), `userId → User.id` | — | `userId` | Cascade / SetNull |
| `Theme` | `id` | `userId → User.id` | `slug` | `userId`, `isPublic` | Cascade |
| `ThemeVersion` | `id` | `themeId → Theme.id`, `userId → User.id` | — | `themeId` | Cascade |
| `ThemeLike` | `id` | `themeId`, `userId` | `(themeId, userId)` | `themeId` | Cascade |
| `ThemeRating` | `id` | `themeId`, `userId` | `(themeId, userId)` | `themeId` | Cascade |
| `SkinLike` | `id` | `skinId`, `userId` | `(skinId, userId)` | `skinId` | Cascade |
| `ProfileAudit` | `id` | `userId` | — | `(userId, createdAt)` | Cascade |
| `RepoAudit` | `id` | `userId` | — | `(userId, owner, name, createdAt)` | Cascade |
| `ProfileSnapshot` | `id` | `userId` | — | `(userId, createdAt)` | Cascade |

### Règles d'accès aux données

- **Pas de sécurité au niveau ligne** : l'isolation repose sur le filtrage applicatif par `userId` dans chaque requête (ex. `findFirst({ where: { id, userId } })`, `deleteMany({ where: { id, userId } })`).
- Les entités publiques sont exposées via `isPublic: true` uniquement (`listPublicSkins`, `getPublicSkinBySlug`, `listPublicThemes`, `getPublicTheme`).
- Les `Json` (`configuration`, `document`, `report`, `input`, `payload`) sont toujours revalidés à la lecture (`parseSkinConfig`, `coerceThemeDocument`).

### Flux CRUD

#### Create

| Entité | Déclencheur | Fichier |
| --- | --- | --- |
| `User` + `GitHubConnection` + `Session` | Callback OAuth | [callback/route.ts](src/app/api/auth/github/callback/route.ts) |
| `Skin` | `createSkin`, `duplicateSkin`, `installSkin`, `applyTheme` (nouveau skin) | [skins.ts](src/server/actions/skins.ts), [themes.ts](src/server/actions/themes.ts) |
| `SkinVersion` | `applyDeployment` (backup) | [deploy.ts](src/server/actions/deploy.ts) |
| `Deployment` | `applyDeployment` (succès ou échec) | [deploy.ts](src/server/actions/deploy.ts) |
| `Theme` + `ThemeVersion` | `createTheme`, `duplicateTheme`, `importTheme`, autosave versionné | [themes.ts](src/server/actions/themes.ts) |
| `SkinLike` / `ThemeLike` / `ThemeRating` | `toggleSkinLike`, `toggleThemeLike`, `rateTheme` | [skins.ts](src/server/actions/skins.ts), [themes.ts](src/server/actions/themes.ts) |
| `ProfileAudit` | `runProfileAudit` | [audit.ts](src/server/actions/audit.ts) |
| `ProfileSnapshot` | `applyAuditChanges` (avant écriture) | [audit.ts](src/server/actions/audit.ts) |
| `RepoAudit` | `scanRepositoryHealth` | [health.ts](src/server/actions/health.ts) |

#### Read

| Cas | Requête | Fichier |
| --- | --- | --- |
| Dashboard | `listSkins`, `getActiveSkin`, `getDeployments`, `count(SkinVersion)`, `user + connection` | [src/lib/queries.ts](src/lib/queries.ts) |
| Éditeur | `getSkin(userId, id)` | [src/lib/queries.ts](src/lib/queries.ts) |
| Marketplace | `listPublicSkins` (recherche + tri + likes) | [src/lib/queries.ts](src/lib/queries.ts) |
| Skin public | `getPublicSkinBySlug` | [src/lib/queries.ts](src/lib/queries.ts) |
| Thèmes perso | `listUserThemes`, `getThemeForUser`, `getThemeVersions` | [src/lib/themes/queries.ts](src/lib/themes/queries.ts) |
| Thèmes publics | `listPublicThemes` (max 120 lignes puis tri/filtre en mémoire), `getPublicTheme`, `getThemeById` | [src/lib/themes/queries.ts](src/lib/themes/queries.ts) |
| Session | `findUnique({ token }, include user)` | [src/lib/session.ts](src/lib/session.ts) |
| Jeton | `findUnique({ userId })` + déchiffrement | [src/lib/github.ts](src/lib/github.ts) |
| Sitemap | skins et thèmes publics (slug + updatedAt) | [src/app/sitemap.ts](src/app/sitemap.ts) |

#### Update

| Cas | Mécanisme |
| --- | --- |
| Profil utilisateur | `db.user.update` (callback OAuth, `syncGithubProfile`, `applyDeployment` → `lastSyncedAt`) |
| Skin | `updateSkin`, `setActiveSkin` (transaction), `setWidgetEnabled`, `restoreVersion`, `applyTheme` |
| Thème | `saveTheme`, `restoreThemeVersion`, `setDefaultTheme` (transaction), `toggleThemeFavorite`, `setThemeVisibility` |
| Compteurs | `installs: { increment: 1 }`, `downloads: { increment: 1 }` |
| Snapshot | `restoredAt: new Date()` |

#### Delete

| Cas | Mécanisme |
| --- | --- |
| Skin | `deleteSkin` → `deleteMany({ id, userId })` (cascade versions/déploiements/likes) |
| Thème | `deleteTheme` → `deleteMany` (cascade versions/likes/notes) |
| Version | `deleteVersion` → `deleteMany({ id, userId })` |
| Like | `delete({ id })` après recherche d'unicité |
| Session | `destroySession` → `deleteMany({ token })` ; suppression à l'expiration |
| Connexion GitHub | `disconnectGithub` → `deleteMany({ userId })` |

---

## SECTION 11 — Authentification et autorisations

### Système d'authentification

Authentification **uniquement via GitHub OAuth 2.0, Authorization Code + PKCE (S256)**, implémentée à la main (aucune dépendance Auth.js/NextAuth/Passport). Il n'existe ni inscription par email, ni mot de passe, ni récupération de mot de passe, ni MFA, ni OAuth secondaire (NON TROUVÉ).

| Étape | Détail technique | Fichier |
| --- | --- | --- |
| 1. Démarrage | `state = randomBytes(16).hex`, `verifier = randomBytes(32).base64url`, `challenge = sha256(verifier).base64url` | [api/auth/github/route.ts](src/app/api/auth/github/route.ts) |
| 2. Cookies | `gss_oauth_state`, `gss_oauth_verifier`, `gss_oauth_next` — `httpOnly`, `SameSite=Lax`, `secure` en production, `maxAge=600`, `path=/` | idem |
| 3. Redirection | `https://github.com/login/oauth/authorize?client_id&redirect_uri&scope&state&code_challenge&code_challenge_method=S256&allow_signup=true` | [src/lib/github.ts](src/lib/github.ts) |
| 4. Retour | Vérification `state` par comparaison à temps constant (`safeEqual`) | [callback/route.ts](src/app/api/auth/github/callback/route.ts) |
| 5. Échange | `POST /login/oauth/access_token` avec `client_secret` + `code_verifier` | [src/lib/github.ts](src/lib/github.ts) |
| 6. Profil | `GET /user` (+ `GET /user/emails` si email absent) | idem |
| 7. Compte | `db.user.upsert({ where: { githubId } })` — création ou mise à jour | callback |
| 8. Jeton | `encryptToken` (AES-256-GCM) → `GitHubConnection` | [src/lib/crypto.ts](src/lib/crypto.ts) |
| 9. Session | `createSession(user.id)` → token aléatoire 32 octets + cookie | [src/lib/session.ts](src/lib/session.ts) |
| 10. Nettoyage | Suppression des 3 cookies OAuth, `Cache-Control: no-store` | callback |

### Sessions, tokens et cookies

| Élément | Détail |
| --- | --- |
| Type de session | **Opaque serveur** : token aléatoire stocké dans `Session.token` (pas de JWT, pas de signature cryptographique) |
| TTL | 30 jours (`1000*60*60*24*30`) |
| Cookie de session | `gss_session` — `httpOnly`, `SameSite=Lax`, `secure` en production, `path=/`, `expires` = expiration de la session |
| Validation | Regex de format `/^[A-Za-z0-9_-]{43}$/` avant toute requête base |
| Expiration | Suppression automatique de la ligne à la lecture si `expiresAt <= now` |
| Refresh token | NON TROUVÉ (pas de rotation) |
| Jeton GitHub | Chiffré AES-256-GCM, `iv.tag.ciphertext` en base64url, jamais envoyé au navigateur |
| Clé de chiffrement | `TOKEN_ENCRYPTION_KEY` base64 devant décoder exactement 32 octets (sinon erreur explicite) |
| Rotation de clé | Aucune procédure automatique : changer la clé rend les jetons existants illisibles (reconnexion requise) |
| Cookie de langue | `gss_locale` (`maxAge` 1 an, `SameSite=Lax`, `secure` si HTTPS) |

### Parcours d'authentification

```mermaid
sequenceDiagram
  autonumber
  participant U as Utilisateur
  participant App as Next.js
  participant GH as GitHub
  participant DB as PostgreSQL

  U->>App: GET /login
  App-->>U: Page + bouton Continue with GitHub
  U->>App: GET /api/auth/github?next=/dashboard
  App->>App: rate limit 30/min par IP
  App->>App: state + verifier + challenge S256
  App-->>U: 302 + 3 cookies httpOnly (10 min)
  U->>GH: authorize (client_id, redirect_uri, scope, challenge)
  GH-->>U: consentement
  U->>App: GET /api/auth/github/callback?code&state
  App->>App: safeEqual(state cookie, state)
  App->>GH: POST access_token (code + code_verifier + secret)
  GH-->>App: access_token + scope
  App->>GH: GET /user (+ /user/emails)
  GH-->>App: profil
  App->>DB: upsert User
  App->>DB: upsert GitHubConnection (token chiffré)
  App->>DB: create Session
  App-->>U: 302 next + cookie gss_session + suppression cookies OAuth
```

### Déconnexion

| Cas | Effet |
| --- | --- |
| `logout()` | Supprime la ligne `Session` + cookie, redirige vers `/` (le jeton GitHub reste) |
| `disconnectGithub()` | Supprime `GitHubConnection` **et** la session ; l'utilisateur est déconnecté de l'application ; les skins restent |
| Expiration | Ligne supprimée à la première lecture suivante ; cookie orphelin ignoré |

### Rôles et permissions

| Notion | État |
| --- | --- |
| Rôles applicatifs (admin, modérateur) | NON TROUVÉ — aucun champ de rôle dans `User`, aucune vérification de rôle |
| Propriété (`owner`) | Seul modèle d'autorisation : chaque action filtre par `userId` |
| Visibilité | `isPublic` sur `Skin` et `Theme` ; les pages publiques exigent `isPublic: true` |
| Scopes GitHub | `read:user user:email public_repo` par défaut (`GITHUB_OAUTH_SCOPES`) ; `user` requis pour modifier la bio ; `public_repo`/`repo` requis pour écrire |
| Modération | NON TROUVÉ (pas de signalement, pas de bannissement) |

### Protection des routes et contrôle d'accès aux données

| Couche | Contrôle | Limite |
| --- | --- | --- |
| Middleware | Format du cookie sur `/dashboard/*` | Ne consulte pas la base |
| `DashboardLayout` | `getCurrentUser()` → `redirect('/login')` si null | — |
| Pages | `requireUser()` sur chaque page dashboard et action | Lance `Error("UNAUTHENTICATED")` |
| Server Actions | `requireUser()` + `findFirst({ id, userId })` | Retourne `{ ok: false }` propre |
| Route IA | `getCurrentUser()` + rate limit | 401 |
| Export | Vérification `isPublic` puis propriétaire | 403 |
| Pages publiques | `isPublic: true` obligatoire | 404 si privé |
| OAuth | state + PKCE + rate limit | — |

### Protections complémentaires observées

- `safeEqual` (comparaison à temps constant) pour le `state` OAuth.
- `safeNextPath` contre l'open-redirect.
- Assainissement Markdown (`rehype-sanitize`) sur tout contenu rendu.
- Imports de thème : HTTPS obligatoire, anti-SSRF (résolution DNS + liste d'adresses privées), revalidation des redirections, limite 200 KB, rejet de `<script`/`javascript:`.
- En-têtes de sécurité statiques dans [next.config.ts](next.config.ts) : `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `Strict-Transport-Security`.
- `Content-Security-Policy` construite **par requête** dans [src/middleware.ts](src/middleware.ts) (nonce `script-src 'strict-dynamic'`, `style-src 'unsafe-inline'` pour l'aperçu de thème), désactivée en développement ; bascule `Content-Security-Policy-Report-Only` via `CSP_REPORT_ONLY`.
- Sites de thème générés : CSP en méta **première balise de `<head>`** (`default-src 'none'`), aperçu en iframe `sandbox=""`.
- `X-Robots-Tag: noindex` sur `/dashboard` et `/api`.

---

## SECTION 12 — Infrastructure et environnements

### Infrastructure déclarée

| Élément | Fichier / variable | Statut |
| --- | --- | --- |
| Hébergement frontend + backend | Vercel (`framework: "nextjs"`) | **DÉCLARÉ** — [vercel.json](vercel.json) + [DEPLOYMENT.md](DEPLOYMENT.md) ; aucun déploiement vérifiable depuis le dépôt |
| Base de données | PostgreSQL managé externe | **DÉCLARÉ** — `DATABASE_URL` |
| Domaine / URL canonique | `APP_URL` (utilisé par `metadataBase`, canonical, sitemap, OAuth) | **DÉCLARÉ** (CONFIRMÉ dans le code, valeur NON VÉRIFIÉE) |
| Certificat SSL | Fourni par l'hébergeur (HSTS activé côté application) | **DÉDUIT** |
| CDN | Vercel Edge (images/static) | **DÉDUIT** |
| DNS | Non versionné | **NON TROUVÉ** |
| Reverse proxy | Non versionné | **NON TROUVÉ** (Vercel en fournit un implicitement) |

### Fichiers d'infrastructure présents / absents

| Fichier attendu | Présent | Contenu |
| --- | --- | --- |
| `vercel.json` | Oui | `{ "$schema": "…", "framework": "nextjs", "crons": [{ "path": "/api/cron/cleanup", "schedule": "0 3 * * *" }] }` — aucun rewrite, aucune function |
| `Dockerfile` | Non | NON TROUVÉ |
| `docker-compose.yml` | Non | NON TROUVÉ |
| `netlify.toml` | Non | NON TROUVÉ |
| `nginx.conf` | Non | NON TROUVÉ |
| `.github/workflows/*` | Oui | [ci.yml](.github/workflows/ci.yml) : jobs `quality` (lint, typecheck, tests + couverture, i18n, build), `migrations` (PostgreSQL 16, `db:deploy`, `migrate status`, `migrate diff`) et `e2e` (Playwright) |
| Scripts de déploiement | Oui (partiel) | [scripts/check-deploy.mjs](scripts/check-deploy.mjs) : validation **avant** déploiement, ne déploie rien |
| Configuration cloud | Non | NON TROUVÉ |

### En-têtes HTTP et cache (application)

| Portée | En-têtes |
| --- | --- |
| `/(.*)` | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy` (camera/micro/geo/payment/usb = `()`), `Strict-Transport-Security: max-age=63072000; includeSubDomains`, CSP en production |
| `/branding/:path*` | `Cache-Control: public, max-age=31536000, immutable` |
| `/dashboard/:path*` | `X-Robots-Tag: noindex, nofollow` |
| `/api/:path*` | `X-Robots-Tag: noindex, nofollow` |
| Toutes les pages | `Content-Security-Policy` (ou `…-Report-Only` si `CSP_REPORT_ONLY=true`), générée par le middleware |
| Toutes les routes si `VERCEL_ENV=preview` | `X-Robots-Tag: noindex, nofollow` |

CSP (production, par requête, nonce base64 aléatoire) : `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self' https://github.com; script-src 'self' 'nonce-<frais>' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; media-src 'self' https:; frame-src 'self'; upgrade-insecure-requests`. Le nonce est aussi posé sur la requête (`x-nonce`), ce qui permet à Next de signer ses scripts inline et à `JsonLd` de signer le JSON-LD. Aucun `'unsafe-inline'`/`'unsafe-eval'` de script en production.

### Images distantes autorisées (`next.config.ts`)

`avatars.githubusercontent.com`, `github-readme-stats.vercel.app`, `github-readme-streak-stats.herokuapp.com`, `github-profile-trophy.vercel.app`, `github-readme-activity-graph.vercel.app`, `img.shields.io`, `komarev.com`. Formats servis : `image/avif`, `image/webp`.

Autres réglages : `htmlLimitedBots: /.*/` (métadonnées toujours dans `<head>`), `poweredByHeader: false`, `outputFileTracingRoot: process.cwd()`, `reactStrictMode: true`.

### Environnements

| Environnement | Définition | Preuves |
| --- | --- | --- |
| **Local** | `npm run dev`, `.env` local, PostgreSQL local | [README.md](README.md), [.env.example](.env.example) |
| **Développement** | Identique au local ; CSP désactivée pour le HMR | [next.config.ts](next.config.ts) |
| **Preview** | Déploiement Vercel de branche ; `VERCEL_ENV=preview` → noindex global + `robots.txt` bloquant | [next.config.ts](next.config.ts), [robots.ts](src/app/robots.ts) |
| **Production** | `NODE_ENV=production`, HTTPS, CSP, HSTS, `APP_URL` public | [DEPLOYMENT.md](DEPLOYMENT.md), [check-deploy.mjs](scripts/check-deploy.mjs) |
| **Staging** | NON TROUVÉ | — |

### Distinction infrastructure déclarée / détectée / non vérifiable

| Niveau | Éléments |
| --- | --- |
| **Déclarée** (documentation, variables) | Vercel, PostgreSQL managé, domaine personnalisé, OAuth GitHub app, éventuellement Z.ai |
| **Détectée dans le code** | Headers de sécurité, CSP, cache `/branding`, noindex dashboard/api, `htmlLimitedBots`, `revalidate 3600` du sitemap, `VERCEL_ENV` lu à l'exécution |
| **Non vérifiable** | Existence réelle d'un projet Vercel, d'une base en production, d'un domaine, d'un certificat, d'une variable configurée, d'un déploiement actif |

---

## SECTION 13 — Configuration et variables d'environnement

> Aucune valeur réelle n'est reproduite dans ce document. Les fichiers `.env` et `.env.local` sont exclus de la lecture (règle de sécurité) et ignorés par Git.

### Inventaire des variables

| Variable | Rôle (déduit du code) | Fichiers consommateurs | Obligatoire | Environnement | Type |
| --- | --- | --- | --- | --- | --- |
| `APP_URL` | URL canonique publique : `metadataBase`, canonical, OG, sitemap, robots, `redirect_uri` OAuth | [src/lib/env.ts](src/lib/env.ts), [src/lib/seo.ts](src/lib/seo.ts), [src/lib/github.ts](src/lib/github.ts), [robots.ts](src/app/robots.ts), [sitemap.ts](src/app/sitemap.ts) | **Oui** en production | Tous | URL absolue sans slash final |
| `DATABASE_URL` | Chaîne de connexion PostgreSQL (CLI Prisma + runtime `PrismaPg`) | [prisma.config.ts](prisma.config.ts), [src/lib/db.ts](src/lib/db.ts), [src/lib/env.ts](src/lib/env.ts) | **Oui** | Tous | `postgresql://…` |
| `GITHUB_CLIENT_ID` | Identifiant de l'OAuth app | [src/lib/env.ts](src/lib/env.ts), [src/lib/github.ts](src/lib/github.ts) | **Oui** | Tous | chaîne |
| `GITHUB_CLIENT_SECRET` | Secret de l'OAuth app (serveur uniquement) | [src/lib/github.ts](src/lib/github.ts) | **Oui** | Tous | secret |
| `GITHUB_OAUTH_SCOPES` | Scopes demandés (séparés par espaces/virgules) | [src/lib/env.ts](src/lib/env.ts) | Non (défaut `read:user user:email public_repo`) | Tous | liste |
| `AUTH_SECRET` | Déclaré comme secret de session et exigé par `assertServerConfig` + `deploy:check` | [src/lib/env.ts](src/lib/env.ts), [scripts/check-deploy.mjs](scripts/check-deploy.mjs) | **Oui** (contrôle) | Tous | ≥ 32 caractères |
| `TOKEN_ENCRYPTION_KEY` | Clé AES-256-GCM des jetons GitHub (base64, 32 octets) | [src/lib/crypto.ts](src/lib/crypto.ts), [src/lib/env.ts](src/lib/env.ts) | **Oui** | Tous | base64 32 octets |
| `NODE_ENV` | Mode d'exécution (secure cookies, logging Prisma, CSP, fast-refresh) | [src/lib/env.ts](src/lib/env.ts), [src/lib/db.ts](src/lib/db.ts), [next.config.ts](next.config.ts) | Fourni par Next | — | `development` \| `production` \| `test` |
| `VERCEL_ENV` | Détection preview (noindex global, robots) | [next.config.ts](next.config.ts), [robots.ts](src/app/robots.ts) | Non | Vercel | chaîne |
| `NEXT_PUBLIC_GITHUB_REPO_URL` | Dépôt officiel → liens footer (GitHub, issues, discussions, changelog, SECURITY, contribute) | [src/lib/site-links.ts](src/lib/site-links.ts) | Non (liens masqués si absent) | Build (préfixe public) | URL https |
| `GITHUB_REPO_URL` / `GITHUB_REPOSITORY_URL` | Alias serveur du même dépôt | [src/lib/site-links.ts](src/lib/site-links.ts) | Non | Runtime | URL https |
| `NEXT_PUBLIC_GITHUB_SPONSORS_URL` / `GITHUB_SPONSORS_URL` | Lien GitHub Sponsors | [src/lib/site-links.ts](src/lib/site-links.ts) | Non | Build / runtime | URL https |
| `NEXT_PUBLIC_BUYMEACOFFEE_URL` / `BUYMEACOFFEE_URL` / `VITE_BUYMEACOFFEE_URL` | Bloc « Buy Me a Coffee » du footer | [src/lib/site-links.ts](src/lib/site-links.ts) | Non | Build / runtime | URL https |
| `ZAI_API_KEY` | Active le générateur IA | [src/lib/ai.ts](src/lib/ai.ts) | Non (feature 503) | Serveur | secret |
| `ZAI_API_BASE` | Base de l'endpoint compatible OpenAI | [src/lib/ai.ts](src/lib/ai.ts) | Non (défaut `https://api.z.ai/api/paas/v4`) | Serveur | URL |
| `ZAI_MODEL` | Modèle demandé | [src/lib/ai.ts](src/lib/ai.ts) | Non (défaut `glm-4.6`) | Serveur | chaîne |

### Comportement en l'absence de configuration

| Cas | Effet observé dans le code |
| --- | --- |
| `GITHUB_CLIENT_ID`/`SECRET` absents | `/api/auth/github` redirige vers `/login?error=oauth_not_configured` ; `/login` affiche un bandeau « configuration requise » |
| `AUTH_SECRET` / `TOKEN_ENCRYPTION_KEY` / `DATABASE_URL` absents | Listés par `assertServerConfig()` sur `/login` ; les commandes Prisma échouent avec « Connection url is empty » |
| `TOKEN_ENCRYPTION_KEY` invalide (≠ 32 octets) | `encryptToken`/`decryptToken` lèvent une erreur explicite ; `getGithubToken` retourne `null` en cas d'échec de déchiffrement |
| `ZAI_API_KEY` absent | `POST /api/ai/readme` → `503 AI_NOT_CONFIGURED` ; le reste fonctionne |
| Liens de footer absents ou invalides | Le lien correspondant n'est pas rendu (aucune URL inventée) |
| `APP_URL` absent | `http://localhost:3000` par défaut ; sitemap/robots passent en mode « preview » |

### Fichiers de configuration par ailleurs

| Fichier | Rôle |
| --- | --- |
| [.gitignore](.gitignore) | Ignore `.env`, `.env.local`, `.env.*.local`, `.next`, `node_modules`, `prisma/*.db`, `*.tsbuildinfo`, `i18n-report.json`, `src/generated/` |
| [prisma.config.ts](prisma.config.ts) | Charge `dotenv/config`, déclare `schema`, `migrations.path`, `datasource.url` |
| [next.config.ts](next.config.ts) | Headers, images, `htmlLimitedBots`, `poweredByHeader`, `reactStrictMode` |
| [tailwind.config.ts](tailwind.config.ts) | `darkMode: "class"`, `content: ./src/**/*.{ts,tsx,mdx}`, palette, ombres, animations |
| [vitest.config.ts](vitest.config.ts) | `environment: node`, `include: src/**/*.test.ts`, alias `@` |
| [tsconfig.json](tsconfig.json) | `strict`, `noUncheckedIndexedAccess`, `paths: { "@/*": ["./src/*"] }` |
| [postcss.config.mjs](postcss.config.mjs) | `tailwindcss` + `autoprefixer` |

Aucun feature flag applicatif (type LaunchDarkly/`process.env.FEATURE_*`) n'existe : les seuls « drapeaux » sont l'absence de clé IA et la présence des variables de liens.

### Exemple de fichier d'environnement (placeholders uniquement)

> Ce bloc est fourni à titre documentaire ; il ne remplace ni `.env` ni `.env.example` existants.

```bash
# URL canonique (sans slash final)
APP_URL="https://example.com"

# PostgreSQL (direct pour db push, pooler pour le runtime serverless)
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB?schema=public&sslmode=require"

# OAuth app GitHub
GITHUB_CLIENT_ID="your-client-id"
GITHUB_CLIENT_SECRET="your-client-secret"
GITHUB_OAUTH_SCOPES="user user:email public_repo"

# Secrets
AUTH_SECRET="replace-with-random-32-bytes-base64"
TOKEN_ENCRYPTION_KEY="replace-with-32-bytes-base64"

# Liens de footer optionnels
NEXT_PUBLIC_GITHUB_REPO_URL=""
NEXT_PUBLIC_GITHUB_SPONSORS_URL=""
NEXT_PUBLIC_BUYMEACOFFEE_URL=""

# Générateur IA optionnel (endpoint compatible OpenAI)
ZAI_API_KEY=""
ZAI_API_BASE="https://api.z.ai/api/paas/v4"
ZAI_MODEL="glm-4.6"
```

---

## SECTION 14 — Processus et flux de données

### Flux 1 — Publication du README de profil (synchrone)

| Étape | Détail |
| --- | --- |
| 1. Déclencheur | Clic « Apply to GitHub » (ou ouverture automatique si `autoSync`) |
| 2. Origine | `ApplyToGithub` → `prepareDeployment(skinId)` |
| 3. fonction | `requireUser`, `findFirst(skin)`, `getGithubToken`, `connectionCanWrite` |
| 4. Service intermédiaire | `inspectProfileRepository` → `githubFetch` |
| 5. API/base | GitHub REST (`/repos/:u/:u`, `/contents/README.md`) + PostgreSQL |
| 6. Transformation | `parseSkinConfig` → `renderReadme` → `diffStats` |
| 7. Réponse | `{ repository, repoUrl, repoExists, branch, currentReadme, nextReadme, sha, diff }` |
| 8. UI | Dialogue : nombre de lignes ajoutées/supprimées, README rendu et brut, consentement |
| 9. Erreurs | 401/403/404/409 → message mappé ; conflit SHA → demander un rechargement |

Puis `applyDeployment({ skinId, expectedSha, createRepo, confirmed: true })` : nouveau `inspectProfileRepository`, comparaison stricte (`trim`), vérification SHA, `PUT /contents/README.md`, `SkinVersion`, `Deployment`, transaction `isActive` + `readme`.

```mermaid
sequenceDiagram
  autonumber
  participant U as Utilisateur
  participant UI as ApplyToGithub
  participant A as deploy.ts
  participant DB as PostgreSQL
  participant GH as GitHub REST

  U->>UI: Apply to GitHub
  UI->>A: prepareDeployment(skinId)
  A->>DB: skin + GitHubConnection
  DB-->>A: config + scopes
  A->>GH: GET /repos/u/u + /contents/README.md
  GH-->>A: contenu + blob sha
  A->>A: parseSkinConfig + renderReadme + diffStats
  A-->>UI: preview (diff, sha, repoExists)
  U->>UI: confirmation explicite
  UI->>A: applyDeployment(confirmed=true, expectedSha)
  A->>GH: GET /repos/u/u (+ création si consentie)
  GH-->>A: état courant
  A->>A: vérif sha + égalité du README
  A->>GH: PUT /contents/README.md (message + committer)
  GH-->>A: commit sha + html_url
  A->>DB: INSERT SkinVersion (backup)
  A->>DB: INSERT Deployment (success)
  A->>DB: UPDATE User.lastSyncedAt
  A->>DB: transaction isActive=false puis skin actif + readme
  A-->>UI: { commitUrl, commitSha, repository }
  UI-->>U: toast de succès + lien commit
```

### Flux 2 — Génération IA de README (synchrone, bornée)

```mermaid
sequenceDiagram
  autonumber
  participant UI as AiGeneratorDialog
  participant API as /api/ai/readme
  participant S as session.ts
  participant RL as rate-limit.ts
  participant AI as ai.ts
  participant Z as Z.ai

  UI->>API: POST { role, skills, highlights, tone }
  API->>API: content-length ≤ 16 384
  API->>S: getCurrentUser()
  alt non connecté
    API-->>UI: 401
  end
  API->>RL: rateLimit(ai:userId, 5, 60s)
  alt limite atteinte
    API-->>UI: 429 + Retry-After
  end
  API->>API: Zod requestSchema
  API->>AI: generateReadmeMarkdown(input)
  AI->>Z: POST /chat/completions (temp 0.6, timeout 30s)
  Z-->>AI: choices[0].message.content
  AI->>AI: stripFences + trim + slice(8000)
  AI-->>API: markdown
  API-->>UI: 200 { markdown }
  UI-->>UI: aperçu Markdown puis « Use this draft »
```

### Flux 3 — Application d'un thème à un skin (synchrone)

1. `applyTheme({ source, skinId })` → `requireUser`.
2. `resolveTheme(userId, source, { allowPublic: true })` : soit `builtin:<slug>` (catalogue mémoire), soit une ligne `Theme` possédée ou publique, revalidée par `parseThemeDocument`.
3. **Avec `skinId`** : skin possédé → `parseSkinConfig` → `applyThemeToSkinConfig` (ne remplace que `theme` et `header.variant`/`bannerUrl`) → `UPDATE` ; `installs + 1` si thème en base ; `revalidatePath` dashboard et éditeur.
4. **Sans `skinId`** : `themeToSkinConfig(document, profil)` initialise un nouveau skin (identité issue du compte, widgets par défaut du thème, footer « Theme: … »), `isActive` si premier skin, `installs + 1` et `isFavorite: true` si thème en base.
5. Invariant : le contenu du profil (nom, bio, sections, stack, widgets, footer, Markdown) n'est **jamais** écrasé lors d'une application à un skin existant.

### Flux 4 — Audit de profil puis application (deux temps)

```mermaid
sequenceDiagram
  autonumber
  participant UI as ProfileAuditDashboard
  participant A as audit.ts
  participant GH as GitHub REST
  participant AN as audit/analyze.ts
  participant DB as PostgreSQL

  UI->>A: runProfileAudit(positioning)
  A->>A: rateLimit(audit:userId, 6, 60s)
  A->>GH: GET /user, /users/:login/repos?per_page=100
  A->>GH: README + releases des 8 meilleurs dépôts
  GH-->>A: données (403/429 → null, non bloquant)
  A->>AN: analyzeProfile(input + positioning)
  AN-->>A: report { score, categories, findings, projects, skills, bio }
  A->>DB: INSERT ProfileAudit(report, input)
  A-->>UI: { auditId, report }
  UI->>A: generateAuditReadme({ auditId, styleId, projects })
  A-->>UI: markdown + styleLabel
  UI->>A: applyAuditChanges({ bio, applyReadme, styleId, projects })
  A->>DB: INSERT ProfileSnapshot(profile)
  A->>GH: PATCH /user { bio }
  A->>DB: INSERT ProfileSnapshot(readme)
  A->>GH: GET /repos/:u/:u + PUT README (sha relu)
  A-->>UI: { bioApplied, readmeUrl, notes }
```

### Flux 5 — Scan Project Health puis correctifs (deux temps)

1. `listAuditableRepositories()` → `GET /user/repos?per_page=100&sort=pushed&affiliation=owner,collaborator,organization_member` (client, au montage si connecté).
2. `scanRepositoryHealth({ owner, repo, mode })` → rate limit 4/min → `fetchRepoSnapshot` (métadonnées, dernier commit, arbre récursif, contenus texte) → `parseManifests` → `queryOsv` → `scanRepository` → `buildFixProposals` → `INSERT RepoAudit` → renvoie `report`, `proposals`, `auditId`, `history`.
3. `applyHealthFixes({ owner, repo, fixIds })` → rate limit 3/min → rescan rapide → revalidation des `fixIds` → `POST /git/refs` (branche) → `PUT /contents/*` (jamais d'écrasement) → `POST /pulls` → renvoie `branch`, `pullRequestUrl`, `applied`/`skipped`.
4. `exportHealthReport(auditId)` → `reportToMarkdown` → téléchargement côté client via Blob.

### Flux 6 — Import distant d'un thème (synchrone, anti-SSRF)

```mermaid
sequenceDiagram
  autonumber
  participant UI as ThemeImporter
  participant A as themes.ts
  participant IO as themes/io.ts
  participant DNS as Résolution DNS
  participant WEB as Serveur distant

  UI->>A: previewRemoteTheme({ kind, url | repository })
  A->>A: rateLimit(theme-import:userId, 10, 60s)
  A->>IO: fetchRemoteTheme(url) | fetchThemeFromGithub(...)
  IO->>IO: assertSafeHttpsUrl (protocole, port, hôte)
  IO->>DNS: lookup(hostname, all)
  alt adresse privée / loopback / non résolue
    IO-->>A: erreur explicite
  end
  IO->>WEB: GET (redirect manual, Accept json, timeout 15s)
  WEB-->>IO: corps ≤ 200 KB
  IO->>IO: rejet <script|javascript:, JSON.parse
  IO-->>A: { document, source }
  A->>A: parseThemeDocument
  A-->>UI: document validé (rien en base)
  UI->>A: importTheme({ document, source })
  A->>A: createThemeRecord + INSERT ThemeVersion
  A-->>UI: { id }
```

### Flux 7 — Thème → deux rendus (README et site statique)

| Sortie | Générateur | Contenu |
| --- | --- | --- |
| README GitHub | `applyThemeToSkinConfig` puis `renderReadme` | Palette (accent/badge/bg/border), divider, variante de header, badges et widgets ; aucune composition CSS ni animation |
| Site GitHub Pages | `buildThemeSite` (+ `buildLayoutCss` + `buildAnimationCss`) | HTML + CSS complets : composition, densité, animations, fonds ; sans JavaScript ; `prefers-reduced-motion` respecté |

### Flux asynchrones

| Nature | Détail |
| --- | --- |
| Aucun traitement en tâche de fond | Toutes les opérations (GitHub, OSV, IA, ZIP) sont attendues dans la requête |
| Effets différés côté client | `revalidatePath` + `router.refresh()` ; debounce d'autosave (400 ms local, 1 400 ms serveur) ; `Reveal` au scroll |
| Mise en cache | `getCurrentUser` mémoïsé par requête (`cache()` de React) ; `revalidate = 3600` sur le sitemap ; `Cache-Control` immuable sur `/branding` |

---

## SECTION 15 — Internationalisation et accessibilité

### Langues disponibles

| Code | Nom natif | Anglais | Drapeau | Direction | Clés (mesuré) |
| --- | --- | --- | --- | --- | --- |
| `en` | English | English | 🇬🇧 | ltr | 280 (référence) |
| `fr` | Français | French | 🇫🇷 | ltr | 280 |
| `es` | Español | Spanish | 🇪🇸 | ltr | 280 |
| `de` | Deutsch | German | 🇩🇪 | ltr | 280 |
| `it` | Italiano | Italian | 🇮🇹 | ltr | 280 |
| `pt` | Português | Portuguese | 🇵🇹 | ltr | 280 |
| `ja` | 日本語 | Japanese | 🇯🇵 | ltr | 279 |
| `zh` | 中文 | Chinese | 🇨🇳 | ltr | 279 |
| `ar` | العربية | Arabic | 🇸🇦 | **rtl** | 284 |

Les écarts de nombre de clés viennent des formes pluviales propres aux langues ; le script `check-i18n` normalise les suffixes `_zero|_one|_two|_few|_many|_other` avant de comparer (CONFIRMÉ).

### Système de traduction

| Élément | Détail |
| --- | --- |
| Moteur | i18next 27 + react-i18next 18 |
| Catalogues | `src/i18n/locales/<code>.json`, importés statiquement dans [resources.ts](src/i18n/resources.ts) |
| Instance serveur | `createI18nInstance(locale)` (init synchrone, `initAsync: false`), `getFixedT(locale, "translation")` |
| Instance client | Créée dans `I18nProvider` (`useState` paresseux) + `initReactI18next` |
| Fallback | `en` (`fallbackLng`), `nonExplicitSupportedLngs: true` |
| Échappement | `interpolation.escapeValue: false` (React échappe déjà) |
| Typage | `src/i18n/i18next.d.ts` (types de clés) |
| Namespaces | Un seul (`translation`) ; préfixes fonctionnels : `common`, `nav`, `topbar`, `a11y`, `dashboard`, `settings`, `auth`, `errors`, `notFound`, `footer`, `support`, `landing`, `meta` |

### Détection et changement de langue

| Ordre | Source | Fichier |
| --- | --- | --- |
| 1 | Cookie `gss_locale` | [src/i18n/server.ts](src/i18n/server.ts) |
| 2 | En-tête `Accept-Language` (q-values, correspondance de base `pt-BR → pt`) | `negotiateLocale` |
| 3 | Défaut `en` | — |

Côté client, `I18nProvider` : au montage, lit `localStorage["gss.locale"]` et l'applique si différent ; `setLocale` met à jour i18next, `<html lang>`/`dir`, écrit `localStorage` **et** le cookie `gss_locale` (1 an), puis `router.refresh()` dans une transition pour re-rendre les Server Components **sans rechargement complet**.

### Routes multilingues

**Aucune route préfixée par langue** (`/fr/...` n'existe pas). Toutes les URL sont uniques ; le choix de langue est un état client + cookie. Conséquence : le contenu indexé reste une seule version par URL (pas de `hreflang`, NON TROUVÉ).

### RTL

- `dir` calculé par `getLocaleDirection` (`ar` → `rtl`) et appliqué sur `<html>`.
- Le layout dashboard utilise des classes logiques (`lg:ps-[248px]`, `start-0`, `-e`, `ps-/pe-`) pour rester correct en RTL.
- `<main id="main" lang={locale}>` sur la landing.

### Formats de date, nombre et monnaie

`createFormatters(locale)` ([src/i18n/format.ts](src/i18n/format.ts)) expose : `date`, `dateTime`, `number`, `percent`, `currency`, `list` (`Intl.ListFormat`), `relative` (`Intl.RelativeTimeFormat`). Aucune bibliothèque de formatage externe ; valeurs manquantes → `null` pour laisser l'appelant afficher « never »/« jamais » traduit.

Cas particuliers : [src/lib/utils.ts](src/lib/utils.ts) contient encore `formatDate`/`timeAgo` en **en-US/en** codés en dur, utilisés par les pages `deployments`, `integration`, `theme/[slug]`, `version-row` et les cartes de thème (incohérence d'i18n partielle, voir ANNEXE).

### Outils de contrôle

| Outil | Fonction |
| --- | --- |
| [scripts/check-i18n.mjs](scripts/check-i18n.mjs) | Compare chaque locale à `en` : clés manquantes (erreur, sauf `--allow-missing`), interpolation `{{var}}` divergente (erreur), clés en trop (avertissement), clés non référencées dans `src` (avertissement), doublons JSON (erreur), couverture en % ; écrit `i18n-report.json` |
| [src/i18n/coverage.ts](src/i18n/coverage.ts) | `translationCoverage()` : couverture par locale affichée dans `/dashboard/settings` |
| [src/i18n/i18n.test.ts](src/i18n/i18n.test.ts) | Tests de négociation de locale, formatters, parité des catalogues |

### Accessibilité (implémentée)

| Mécanisme | Occurrence |
| --- | --- |
| Lien d'évitement « Aller au contenu » | `RootLayout` → `#main`, visible au focus |
| Focus visible | `:focus-visible { outline: 2px solid #7c5cfc; outline-offset: 2px }` global + `focus-visible:outline-accent` sur les éléments interactifs |
| Landmarks | `<header>`, `<nav aria-label>`, `<main id="main">`, `<footer>`, `<aside>` |
| `aria-current="page"` | Sidebar, onglets de la bibliothèque de thèmes |
| `aria-expanded` | Menu mobile du header, lignes de version |
| `aria-pressed` | Boutons de sélection (démo interactive, aperçu desktop/mobile) |
| `aria-label` | Boutons icône, sélecteur de langue, recherche marketplace/thèmes, toggle de widget |
| `role="alert"` | Bandeaux d'erreur de `/login` |
| `role="radiogroup"` / `role="radio"` + `aria-checked` | Sélecteur de langue en variante `settings` |
| `sr-only` | Texte du lien d'évitement, légende de tableau de compatibilité, libellé du sélecteur |
| `aria-busy` + `aria-live="polite"` | Squelette de chargement du dashboard |
| Tableaux | `<caption class="sr-only">`, `scope="col"`, `scope="row"` (matrice de compatibilité) |
| Images | `alt` explicite partout (avatars, bannières, badges), `aria-hidden` sur les visuels décoratifs |
| Mouvement | `prefers-reduced-motion` respecté : `scroll-behavior`, `BackToTop` (auto), animations de thème désactivables, `motion-reduce:` sur les boutons du footer |
| Cibles tactiles | `min-h-8` / `min-h-11` sur les liens et boutons du footer |
| Formulaires | `Label` associé (`htmlFor`/`id`), `maxLength`, `required`, messages d'erreur en texte |

Limites observées : aucun audit automatisé d'accessibilité en CI, aucun test d'accessibilité (jest-axe/pa11y NON TROUVÉ), `LanguageSelector` en variante compacte utilise `sr-only` + `aria-label` (pas de `<label for>`).

---

## SECTION 16 — SEO et performance

### Metadata

| Élément | Implémentation | Fichier |
| --- | --- | --- |
| `metadataBase` | `new URL(getSiteUrl())` | [src/app/layout.tsx](src/app/layout.tsx) |
| Titre global | `default: "GitSkin — Your GitHub. Your Identity."`, `template: "%s · GitSkin"` | idem |
| Description | `SITE_DESCRIPTION` (constante unique) | [src/lib/seo.ts](src/lib/seo.ts) |
| Keywords / authors / creator / publisher | Déclarés | layout |
| Icônes | `favicon-32.png` (32), `icon-192.png` (192), shortcut `favicon.ico`, apple-touch 180 | layout |
| Open Graph | `type: website`, `siteName`, `og-image.png` 1200×630, locale non déclarée | layout |
| Twitter | `summary_large_image` + image | layout |
| Robots par défaut | `index: true, follow: true` | layout |
| Robots dashboard | `noindex, nofollow` (metadata du layout dashboard) | [dashboard/layout.tsx](src/app/dashboard/layout.tsx) |
| Robots login | `noindex, nofollow` | [login/page.tsx](src/app/login/page.tsx) |
| Canonical | `/` sur la landing ; `/s/<slug>` et `/theme/<slug>` sur les pages publiques | pages concernées |
| Titres dynamiques | `generateMetadata` sur `/login`, `/dashboard`, `/dashboard/settings`, `/s/[slug]`, `/theme/[slug]` | — |
| 404 SEO | `robots: { index: false }` si l'entité n'existe pas | pages publiques |

### Sitemap et robots

- `/sitemap.xml` : 2 entrées statiques (`/` — weekly, priorité 1 ; `/docs` — monthly, priorité 0.6) + skins publics + thèmes publics (`lastModified` = `updatedAt`, monthly, priorité 0.5), dédupliquées ; `revalidate = 3600` ; une panne base ne casse pas le sitemap (try/catch).
- `/robots.txt` : mode bloquant (`Disallow: /`) si `VERCEL_ENV=preview`, `NODE_ENV !== production` ou `APP_URL` localhost ; sinon `allow /` + `disallow /dashboard, /api` + déclaration du sitemap.
- `/login` reste volontairement crawlable pour que son `noindex` soit lu.

### Données structurées (JSON-LD)

| Type | Où | Générateur |
| --- | --- | --- |
| `Organization` + `WebSite` (`@graph`) | Toutes les pages (layout racine) | `buildSiteGraph(base, repository?)` — `sameAs` only si `NEXT_PUBLIC_GITHUB_REPO_URL` est défini |
| `SoftwareApplication` | Landing | `buildSoftwareApplication` (`Offer` à 0 USD, licence MIT) |
| `FAQPage` | Landing (5 questions traduites) | `buildFaqPage` |
| `TechArticle` | `/docs` | `buildTechArticle` |

Sérialisation via `serializeJsonLd` : échappement de `<`, `\u2028`, `\u2029` pour éviter la fermeture prématurée de `</script>`.

### Mode de rendu

| Route | Mode | Preuve |
| --- | --- | --- |
| `/dashboard/**` | Dynamique (`force-dynamic`) | `export const dynamic` du layout dashboard |
| `/dashboard/marketplace`, `/dashboard/widgets`, `/dashboard/deployments`, `/dashboard/integration`, `/dashboard/settings`, `/dashboard/audit`, `/dashboard/project-health`, `/theme/[slug]`, `/s/[slug]` | Dynamique | `export const dynamic = "force-dynamic"` |
| `/`, `/docs`, `/login` | Rendu serveur dynamique de fait (cookies via `getCurrentUser`) | DÉDUIT |
| `/sitemap.xml` | ISR (`revalidate = 3600`) | [sitemap.ts](src/app/sitemap.ts) |
| `/robots.txt`, `/manifest.webmanifest` | Statique/prérendu | conventions Next + tests dédiés |
| Assets `public/**` | Statique long-cache | headers next.config |

Aucun `output: "export"` : le projet n'est **pas** exportable en statique (Server Actions, cookies, middleware, Prisma). C'est explicite dans [ARCHITECTURE.md](ARCHITECTURE.md).

### Optimisation des images et ressources

| Mécanisme | Détail |
| --- | --- |
| `next/image` | Uniquement pour les logos (`unoptimized` car PNG fournis), dimensions intrinsèques respectées, variantes responsive (icône < 640 px, wordmark ≥ 640 px) |
| Images Markdown / avatars | `<img>` natifs avec `loading="lazy"`, `decoding="async"`, `referrerPolicy="no-referrer"` |
| Remote patterns | 7 hôtes autorisés pour `next/image` (avatars GitHub, services de statistiques, shields, komarev) |
| Formats | `image/avif`, `image/webp` configurés |
| Polices | `next/font/google` (Inter), `display: swap`, sous-ensemble `latin` |
| Préchargement | `priority` sur le logo du header/login, `loading="eager"` sur le wordmark du footer |
| Code splitting | Automatique par Next.js (composants `"use client"` isolés) ; aucune configuration manuelle de `dynamic()` (NON TROUVÉ) |
| Cache | `Cache-Control: immutable` sur `/branding` ; `no-store` sur les réponses OAuth et exports ; pas de `stale-while-revalidate` applicatif |
| Compression ZIP | `DEFLATE` (jszip) |

Aucune mesure de performance (Lighthouse, budgets, Web Vitals) n'est versionnée ou exécutée dans ce dépôt (NON TROUVÉ).

---

## SECTION 17 — Tests et qualité

### Outillage

| Élément | Valeur |
| --- | --- |
| Framework | Vitest 3.2.7 |
| Configuration | [vitest.config.ts](vitest.config.ts) — `environment: "node"`, `include: ["src/**/*.test.ts"]`, alias `@` → `./src` |
| Commande | `npm test` (`vitest run`) |
| Couverture | Aucun provider de couverture configuré (`@vitest/coverage-*` NON TROUVÉ), aucune configuration `coverage` |
| Tests de composants / DOM | NON TROUVÉ (aucun jsdom/happy-dom, aucun Testing Library) |
| Tests E2E | NON TROUVÉ (aucun Playwright/Cypress) |
| Mocks / fixtures | Mocks locaux dans les fichiers de test (objets littéraux) ; pas de dossier `__mocks__` ni de fixtures partagées |
| Tests d'API/Server Actions | NON TROUVÉ (les actions ne sont pas testées unitairement) |
| Tests de base de données | NON TROUVÉ |

### Suites existantes (22 fichiers)

| Fichier | Périmètre | Ce qui est vérifié |
| --- | --- | --- |
| [src/lib/skin/schema.test.ts](src/lib/skin/schema.test.ts) | Schéma de skin | 4 tests : défauts, parsing, rejet |
| [src/lib/skin/render.test.ts](src/lib/skin/render.test.ts) | Renderer README | 4 tests : blocs, widgets, divider, profil |
| [src/lib/themes/schema.test.ts](src/lib/themes/schema.test.ts) | Schéma de thème | 7 tests : validation, limites, defaults |
| [src/lib/themes/compat.test.ts](src/lib/themes/compat.test.ts) | Migrations | 7 tests : 0.x → 1.x, rejet 2.x, versionnisme |
| [src/lib/themes/builtin.test.ts](src/lib/themes/builtin.test.ts) | Catalogue intégré | 6 tests : unicité de slug, validité des documents |
| [src/lib/themes/apply.test.ts](src/lib/themes/apply.test.ts) | Application de thème | 3 tests : contenu préservé, couleurs remplacées |
| [src/lib/themes/mixer.test.ts](src/lib/themes/mixer.test.ts) | Mixer | 7 tests : palettes, règles de conflit, determinisme |
| [src/lib/themes/site.test.ts](src/lib/themes/site.test.ts) | Site statique | 6 tests : page sans dépendance, structure par composition, univers 3D en CSS, couche d'animation + standalone, markup équilibré, échappement des métadonnées |
| [src/lib/themes/animations.test.ts](src/lib/themes/animations.test.ts) | Animations | 5 tests : preset `none`, reduced-motion, résolution |
| [src/lib/themes/compatibility.test.ts](src/lib/themes/compatibility.test.ts) | Compatibilité | 6 tests : 3D Pages-only, matrice |
| [src/lib/themes/io.test.ts](src/lib/themes/io.test.ts) | Import/export | 4 tests : refus HTTP, refus loopback/hôtes privés, refus scripts/JSON invalide, contenu du ZIP |
| [src/lib/audit/analyze.test.ts](src/lib/audit/analyze.test.ts) | Scoring d'audit | 14 tests : catégories, findings, déterminisme |
| [src/lib/audit/readme.test.ts](src/lib/audit/readme.test.ts) | README d'audit | 6 tests : 5 styles, contenu non inventé |
| [src/lib/health/scan.test.ts](src/lib/health/scan.test.ts) | Scan de dépôt | 9 tests : règles, scores, checks ignorés |
| [src/lib/diff.test.ts](src/lib/diff.test.ts) | Diff | 4 tests : ajouts, suppressions, inchangé |
| [src/lib/redirects.test.ts](src/lib/redirects.test.ts) | `safeNextPath` | 4 tests : `//`, antislash, contrôle, relatif |
| [src/lib/seo.test.ts](src/lib/seo.test.ts) | SEO | 8 tests : URL, JSON-LD, échappement |
| [src/lib/site-links.test.ts](src/lib/site-links.test.ts) | Liens footer | 6 tests : absence → `null`, protocoles refusés |
| [src/app/robots.test.ts](src/app/robots.test.ts) | `robots()` | 3 tests : preview, production, sitemap |
| [src/app/sitemap.test.ts](src/app/sitemap.test.ts) | `sitemap()` | 3 tests : entrées statiques, dédup, panne base |
| [src/i18n/i18n.test.ts](src/i18n/i18n.test.ts) | i18n | 15 tests : négociation, formatters, parité des catalogues |
| [src/components/markdown.test.ts](src/components/markdown.test.ts) | Markdown | 3 tests : un seul H1 (titres Markdown, HTML brut, README généré) |

### Résultat d'exécution

Exécution réelle effectuée le **2026-12-07** avec `npm test` :

```text
Test Files  22 passed (22)
     Tests  134 passed (134)
  Duration  6.47s
```

Ce résultat atteste uniquement du passage de ces tests unitaires Node. Aucun test E2E, aucun test d'intégration base, aucune mesure de couverture n'a été exécuté (non configuré).

### Qualité statique

| Mécanisme | État |
| --- | --- |
| TypeScript strict + `noUncheckedIndexedAccess` | Configuré |
| `npm run typecheck` (`tsc --noEmit`) | Non exécuté dans cette analyse (il régénère le client Prisma) |
| ESLint | **NON TROUVÉ** : aucun `.eslintrc*`, aucune config plate, aucun script `lint` ; les commentaires `// eslint-disable-next-line` sont présents mais aucune dépendance ESLint n'est déclarée |
| Prettier | NON TROUVÉ |
| Hooks Git (Husky, lefthook) | NON TROUVÉ |
| CI | NON TROUVÉ |
| Scripts de vérification dédiés | `i18n:check`, `deploy:check` (manuels) |

---

## SECTION 18 — Scripts et commandes

### Scripts npm

| Commande | Description | Fonctionnement | Fichier exécuté | Prérequis | Environnement |
| --- | --- | --- | --- | --- | --- |
| `npm install` | Installe les dépendances puis génère le client Prisma | `postinstall` → `prisma generate` | [package.json](package.json) | Node 22, accès npm | Local/CI |
| `npm run dev` | Serveur de développement Next.js | `next dev` (port 3000 par défaut) | — | `.env` minimal (DB recommandée) | Dev |
| `npm run build` | Build de production | `prisma generate` puis `next build` | — | `.env` (APP_URL, DB, secrets) | Production |
| `npm run start` | Démarre le serveur buildé | `next start` | — | `npm run build` préalable | Production |
| `npm run typecheck` | Vérifie les types | `prisma generate && tsc --noEmit` | [tsconfig.json](tsconfig.json) | Dépendances installées | Dev/CI |
| `npm test` | Tests unitaires | `vitest run` (une passe) | [vitest.config.ts](vitest.config.ts) | — | Dev/CI |
| `npm run i18n:check` | Vérifie les traductions | Compare les catalogues à `en`, valide l'interpolation, les doublons, les clés inutilisées ; écrit `i18n-report.json` ; sort en erreur si clés manquantes (sauf `--allow-missing`) | [scripts/check-i18n.mjs](scripts/check-i18n.mjs) | — | Dev/CI |
| `npm run deploy:check` | Contrôle de pré-déploiement | Valide `APP_URL` (https, origine seule, pas localhost), `DATABASE_URL` (PostgreSQL, pas localhost, sslmode, port poolé), `AUTH_SECRET`, `TOKEN_ENCRYPTION_KEY` (32 octets), `GITHUB_CLIENT_*`, scopes, variables `NEXT_PUBLIC_*` suspectes, URLs de footer, propreté du working tree ; ne déploie rien | [scripts/check-deploy.mjs](scripts/check-deploy.mjs) | `.env` chargé si présent | Dev/CI |
| `npm run db:migrate` | Crée une migration | `prisma migrate dev` | [prisma/schema.prisma](prisma/schema.prisma) | `DATABASE_URL` valide | Dev |
| `npm run db:deploy` | Applique les migrations | `prisma migrate deploy` | [prisma/migrations](prisma/migrations) | `DATABASE_URL` valide | Dev/Prod/CI |
| `npm run db:studio` | Explore la base | `prisma studio` | schéma Prisma | `DATABASE_URL` | Dev |

### Scripts ESM (`scripts/`)

| Script | Entrées | Sorties | Codes de sortie |
| --- | --- | --- | --- |
| `check-i18n.mjs` | `src/i18n/locales/*.json`, sources `src/**/*.{ts,tsx,js,jsx,mjs}` | Affichage `console.table` + `i18n-report.json` | `0` si aucune erreur structurelle, `1` si clés manquantes, interpolation divergente ou doublons |
| `check-deploy.mjs` | `.env` (si présent) + `git status --porcelain` | Rapport trié (✖ / ⚠ / ℹ) | `1` si au moins une erreur, `0` sinon |

### Commandes attendues mais inexistantes

| Commande | Statut |
| --- | --- |
| `npm run lint` | EXISTE (ajouté en M1) |
| `npm run format` | EXISTE (ajouté en M1) |
| `npm run db:migrate` / `db:deploy` | EXISTE (ajouté en M2) |
| `npm run db:seed` | NON TROUVÉ |
| `npm run e2e` / `test:e2e` | NON TROUVÉ |
| `npm run coverage` | NON TROUVÉ |
| Scripts PowerShell / Python / shell | NON TROUVÉ |
| CI/CD (workflow) | EXISTE (`.github/workflows/ci.yml`, ajouté en M1/M2) |

---

## SECTION 19 — Cartographie des dépendances

### Dépendances directes de production (28)

| Paquet | Version | Rôle structurant | Utilisé par |
| --- | --- | --- | --- |
| `next` | 15.5.29 | Framework | tout l'app |
| `react`, `react-dom` | 19.3.1 | UI | tout l'app |
| `@prisma/client`, `@prisma/adapter-pg`, `pg` | 7.10.1 / 7.10.1 / 8.23.1 | Persistance | `src/lib/db.ts` et actions |
| `zod` | 3.25.76 | Validation | actions + schémas |
| `i18next`, `react-i18next` | 27.2.11 / 18.0.3 | i18n | `src/i18n/**` |
| `tailwind-merge`, `clsx`, `class-variance-authority` | 3.7.3 / 2.1.1 / 0.7.1 | UI | `cn`, Button, Badge |
| `@radix-ui/react-dialog`, `-label`, `-slot`, `-switch`, `-tabs` | 1.x | Accessibilité UI | `src/components/ui/**` |
| `@radix-ui/react-dropdown-menu` | 2.1.16 | Déclaré non utilisé | — |
| `lucide-react` | 1.87.0 | Icônes | composants |
| `framer-motion` | 12.43.0 | Animation | `Reveal` |
| `sonner` | 2.0.8 | Toasts | layout + actions client |
| `react-markdown`, `remark-gfm`, `rehype-raw`, `rehype-sanitize` | 10.1.0 / 4.0.1 / 7.0.0 / 6.0.0 | Rendu Markdown sanitisé | `Markdown`, `demote-h1` |
| `jszip` | 3.10.2 | Archive ZIP | `src/lib/themes/io.ts` |
| `dotenv` | 16.6.1 | Chargement `.env` CLI | `prisma.config.ts` |
| `@vercel/analytics` | 2.0.1 | Analytics | layout racine |

### Dépendances de développement (12)

`prisma` (CLI), `typescript`, `vitest`, `tailwindcss`, `postcss`, `autoprefixer`, `@types/node`, `@types/pg`, `@types/react`, `@types/react-dom` — plus les types transitifs.

### Dépendances indirectes notables

| Paquet indirect | Tiré par | Pourquoi c'est important |
| --- | --- | --- |
| `hast` / `hast-util-*` | `react-markdown`, `rehype-*` | Le plugin maison `demoteReadmeH1` manipule l'arbre `hast` typé directement (`import type { Element, Root } from "hast"`) |
| `unified` / `remark-parse` / `mdast-util-*` | chaîne Markdown | Pipeline de rendu |
| `pg-*` / `pg-protocol` | `pg` via l'adaptateur | Connexion PostgreSQL |
| `@prisma/client-runtime` / code généré | Prisma 7 | `src/generated/prisma` |
| `i18next-*` | i18next | Chargement des ressources |
| `@floating-ui/*` | Radix | Positionnement des popovers |

### Modules internes et sens des dépendances

```mermaid
flowchart TD
  APP["src/app (pages + routes)"] --> ACT["src/server/actions"]
  APP --> Q["src/lib/queries"]
  APP --> I18NS["src/i18n/server"]
  APP --> SEO["src/lib/seo"]
  APP --> SITEL["src/lib/site-links"]
  APP --> COMPONENTS["src/components"]
  COMPONENTS --> ACT
  COMPONENTS --> I18NC["src/i18n/provider"]
  COMPONENTS --> SKIN["src/lib/skin"]
  COMPONENTS --> THEMES["src/lib/themes"]
  COMPONENTS --> MIXER["src/lib/themes/mixer"]
  ACT --> Q
  ACT --> DB["src/lib/db"]
  ACT --> SESSION["src/lib/session"]
  ACT --> GITHUBLIB["src/lib/github"]
  ACT --> SKIN
  ACT --> THEMES
  ACT --> AUDIT["src/lib/audit"]
  ACT --> HEALTH["src/lib/health"]
  ACT --> CRYPTO["src/lib/crypto"]
  ACT --> RL["src/lib/rate-limit"]
  THEMES --> SKIN
  THEMES --> CATALOG["src/lib/themes/catalog"]
  THEMES --> IO["src/lib/themes/io"]
  IO --> SITE["src/lib/themes/site"]
  SITE --> LAYOUT["src/lib/themes/layout"]
  SITE --> ANIM["src/lib/themes/animations"]
  AUDIT --> GITHUBLIB
  AUDIT --> SKIN
  HEALTH --> GITHUBLIB
  GITHUBLIB --> DB
  GITHUBLIB --> CRYPTO
  GITHUBLIB --> ENVLIB["src/lib/env"]
  SESSION --> DB
  SESSION --> CRYPTO
  SESSION --> ENVLIB
  DB --> ENVLIB
  SKIN --> UTILS["src/lib/utils"]
  MIDDLEWARE["src/middleware.ts"] --> COOKIE["src/lib/session-cookie"]
  SESSION --> COOKIE
```

### Dépendances circulaires

Aucune dépendance circulaire de modules n'a été identifiée par inspection statique des imports (DÉDUIT). Deux dépendances croisées à surveiller sans cycle complet :

- `src/server/actions/themes.ts` importe le **type** `ActionResult` depuis `src/server/actions/skins.ts` (dépendance de typage uniquement).
- `src/server/actions/audit.ts` et `health.ts` importent aussi ce type depuis `skins.ts`.

Aucun outil de détection automatique (madge, dependency-cruiser) n'est installé.

### Frontières volontairement étanches

| Module | Ne dépend pas de |
| --- | --- |
| `src/lib/skin/**` | Prisma, React, thèmes |
| `src/lib/themes/**` (sauf `apply.ts`/`convert.ts`) | Prisma, React |
| `src/lib/audit/**`, `src/lib/health/**` | Prisma, React (ils reçoivent des données) |
| `src/lib/themes/urls.ts` | tout (helpers client-safe) |

---

## SECTION 20 — Documentation des liens et ressources

### Liens codés en dur dans le code

| Ressource | URL | Catégorie | Utilisation | Fichier source |
| --- | --- | --- | --- | --- |
| API GitHub (REST) | `https://api.github.com` | Service tiers / API | Tous les appels REST | [src/lib/github.ts](src/lib/github.ts) |
| OAuth GitHub | `https://github.com/login/oauth/authorize` | Auth | Démarrage OAuth | [src/lib/github.ts](src/lib/github.ts) |
| OAuth GitHub (token) | `https://github.com/login/oauth/access_token` | Auth | Échange du code | [src/lib/github.ts](src/lib/github.ts) |
| `raw.githubusercontent.com` | `https://raw.githubusercontent.com/:repo/:ref/:path` | Import | Thème depuis un dépôt | [src/lib/themes/io.ts](src/lib/themes/io.ts) |
| Z.ai | `https://api.z.ai/api/paas/v4` (défaut) | IA | Génération de README | [src/lib/ai.ts](src/lib/ai.ts) |
| OSV | `https://api.osv.dev/v1/querybatch` | Sécurité | Vulnérabilités | [src/lib/health/osv.ts](src/lib/health/osv.ts) |
| shields.io | `https://img.shields.io/badge` | Images README | Badges sociaux et technologiques | [src/lib/skin/render.ts](src/lib/skin/render.ts) |
| github-readme-stats | `https://github-readme-stats.vercel.app/api` | Images README | Stats + top langages | [src/lib/skin/render.ts](src/lib/skin/render.ts) |
| streak-stats | `https://streak-stats.demolab.com` | Images README | Streak | idem |
| trophées | `https://github-profile-trophy.vercel.app` | Images README | Trophées | idem |
| activité | `https://github-readme-activity-graph.vercel.app/graph` | Images README | Graphique d'activité | idem |
| typing SVG | `https://readme-typing-svg.demolab.com` | Images README | Lignes animées | idem |
| capsule-render | `https://capsule-render.vercel.app/api` | Images README | Bannière + séparateur dégradé | idem |
| komarev | `https://komarev.com/ghpvc` | Images README | Compteur de vues | idem |
| GitHub (développeurs) | `https://github.com/settings/developers` | Documentation | Création de l'OAuth app (page docs) | [src/app/docs/page.tsx](src/app/docs/page.tsx) |
| GitHub profil | `https://github.com/:username` | Liens applicatifs | « View profile », liens de dépôt | pages dashboard/integration, `github-preview`, renderer |
| GitHub commit | `https://github.com/:repo/commit/:sha` | Liens applicatifs | Journal de déploiements | [deployments/page.tsx](src/app/dashboard/deployments/page.tsx) |
| Licence MIT | `https://opensource.org/license/mit` | Référence légale | JSON-LD `SoftwareApplication.license` | [src/lib/seo.ts](src/lib/seo.ts) |
| Schema.org | `https://schema.org` | Référence | Contexte JSON-LD | [src/lib/seo.ts](src/lib/seo.ts) |
| Avatars GitHub | `https://avatars.githubusercontent.com` | Images | Avatars autorisés (`next/image`) | [next.config.ts](next.config.ts) |

### Liens pilotés par configuration (non inventés)

| Ressource | Variable | Comportement si absente | Fichier |
| --- | --- | --- | --- |
| Dépôt officiel (+ releases, issues, discussions, SECURITY.md, CONTRIBUTING.md, contributors) | `NEXT_PUBLIC_GITHUB_REPO_URL` (ou `GITHUB_REPO_URL`, `GITHUB_REPOSITORY_URL`) | Tous les liens correspondants sont **masqués** | [src/lib/site-links.ts](src/lib/site-links.ts) |
| GitHub Sponsors | `NEXT_PUBLIC_GITHUB_SPONSORS_URL` (ou `GITHUB_SPONSORS_URL`) | Bloc sponsor masqué | idem |
| Buy Me a Coffee | `NEXT_PUBLIC_BUYMEACOFFEE_URL`, `BUYMEACOFFEE_URL`, `VITE_BUYMEACOFFEE_URL` | Bloc support entièrement masqué | idem |

Aucun lien de paiement, aucun réseau social du produit, aucune adresse email de contact n'est codé en dur (CONFIRMÉ). Le renderer génère des liens **appartenant à l'utilisateur** (ses propres profils sociaux), pas au produit.

### URLs internes

| Type | Chemins |
| --- | --- |
| Pages publiques | `/`, `/login`, `/docs`, `/s/<slug>`, `/theme/<slug>` |
| Dashboard | `/dashboard`, `/dashboard/{skins,templates,marketplace,editor,editor/<id>,readme-builder,widgets,deployments,integration,settings,audit,project-health,themes,themes/new,themes/<id>,themes/import,themes/mixer}` |
| API | `/api/auth/github`, `/api/auth/github/callback`, `/api/ai/readme`, `/api/themes/<id>/export` |
| Ancres docs | `#quick-start`, `#github-oauth`, `#designing`, `#theme-studio`, `#publishing`, `#ai`, `#marketplace`, `#languages`, `#project-health`, `#self-hosting`, `#architecture`, `#privacy`, `#license` |
| Ancres landing | `#templates`, `#features`, `#how-it-works`, `#security`, `#faq` |
| Production / dev / staging | Aucune URL de production, de staging ou de domaine n'est présente dans le code : tout passe par `APP_URL` (valeurs NON VÉRIFIÉES) |

### Liens présents uniquement dans la documentation

`/docs`, `README.md`, `DEPLOYMENT.md`, `ARCHITECTURE.md` et les fichiers `docs/project/*` mentionnent des procédures et des cibles (Vercel, pages GitHub, exemples `https://your-domain.com`) ; ce sont des **exemples documentaires**, pas des ressources actives du code.

---

## SECTION 21 — Démarrage et exploitation du projet

### 1. Prérequis système

| Élément | Exigence | Preuve |
| --- | --- | --- |
| Node.js | **22.x** (`engines.node`) | [package.json](package.json) — le README indique « 20+ », voir ANNEXE |
| npm | Fourni avec Node (analyse réalisée avec 10.9.4) | — |
| PostgreSQL | 14+ (documenté) accessible par `DATABASE_URL` | [README.md](README.md) |
| Compte GitHub | Pour créer une OAuth App | — |
| Accès réseau sortant | `api.github.com`, `github.com` (et optionnellement `api.z.ai`, `api.osv.dev`) | code |

### 2. Versions nécessaires

Celles du `package-lock.json` : Next 15.5.29, React 19.3.1, TypeScript 5.9.3, Prisma 7.10.1, Tailwind 3.4.19, Vitest 3.2.7.

### 3. Installation

```bash
npm install
```

`postinstall` exécute `prisma generate` ; le client est écrit dans `src/generated/prisma` (dossier ignoré par Git).

### 4. Dépendances

Aucune dépendance système autre que Node et PostgreSQL. Les binaires Prisma sont téléchargés par npm.

### 5. Variables d'environnement

```bash
cp .env.example .env
# puis renseigner : APP_URL, DATABASE_URL, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET,
# AUTH_SECRET, TOKEN_ENCRYPTION_KEY (openssl rand -base64 32),
# et éventuellement ZAI_API_KEY et les URLs du footer.
```

`.env.example` est un modèle valide et commenté (il contient des valeurs locales de démonstration pour `APP_URL` et `DATABASE_URL`, et des chaînes vides pour les secrets).

### 6. Initialisation de la base

```bash
npm run db:deploy     # applique les migrations versionnées (base vierge)
# optionnel : npm run db:studio
```

### 7-9. Lancement local (frontend et backend dans le même processus)

```bash
npm run dev           # http://localhost:3000
```

Il n'y a pas de commande distincte pour le backend : les Route Handlers et Server Actions sont servis par le même serveur Next.

### 10. Exécution des tests

```bash
npm test              # 22 fichiers / 134 tests (résultat observé)
npm run typecheck     # vérification TypeScript
npm run i18n:check    # parité des traductions
```

### 11. Build

```bash
npm run build         # prisma generate && next build
npm run start         # serveur de production local
```

### 12. Déploiement

1. Commit + push sur `main` (Vercel ne déploie que des commits poussés).
2. Créer l'OAuth App GitHub avec callback `https://<domaine>/api/auth/github/callback`.
3. Renseigner les variables dans le tableau de bord d'hébergement (`APP_URL` = origine canonique, sans slash final).
4. Exécuter `npm run db:deploy` contre la base de production (baseliner une base existante avec `npx prisma migrate resolve --applied 0_init`).
5. `npm run deploy:check` avant le déploiement (validation uniquement).
6. Redéployer après tout changement de `APP_URL` (sitemap et robots sont prérendus).

Détail complet : [DEPLOYMENT.md](DEPLOYMENT.md).

### 13. Vérifications après lancement

| Vérification | Comment |
| --- | --- |
| Application debout | `GET /` renvoie 200 et affiche la landing |
| Locale | `<html lang="en">` par défaut ; changer la langue met à jour `lang`/`dir` |
| OAuth | `/login` → bouton GitHub → retour sur `/dashboard` avec cookie `gss_session` |
| Base | `npm run db:studio` liste les tables ; la connexion GitHub crée `User`, `GitHubConnection`, `Session` |
| Publication | Créer un skin, « Apply to GitHub », vérifier le diff, confirmer, voir le commit |
| Historique | `/dashboard/deployments` affiche le `Deployment` et la `SkinVersion` |
| Thèmes | `/dashboard/themes` liste 101 intégrés + les thèmes personnels |
| Import | `/dashboard/themes/import` refuse une URL HTTP ou privée |
| IA | Sans clé : `/dashboard/readme-builder` → « AI draft » affiche le message 503 |
| SEO | `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/theme.schema.json` répondent |
| Headers | Réponse contient `X-Content-Type-Options`, `Referrer-Policy`, `HSTS` ; CSP en production |

### Maintenance courante

| Tâche | Procédure |
| --- | --- |
| Changer le schéma | Éditer `prisma/schema.prisma`, créer la migration (`npm run db:migrate`) puis l'appliquer (`npm run db:deploy`) |
| Ajouter une langue | Entrée dans `LOCALES` + fichier `src/i18n/locales/<code>.json` + `resources.ts` + vérifier `npm run i18n:check` |
| Ajouter un thème intégré | Seed dans `CORE_BUILTIN_THEMES` ou `THREE_D_THEME_SEEDS` (tests `builtin.test.ts` à passer) |
| Ajouter un widget | Étendre `widgetsSchema` (Zod), `WIDGET_CATALOG`, le renderer, et `widgetIdSchema` de `setWidgetEnabled` |
| Changer la clé de chiffrement | Tous les jetons deviennent illisibles → les utilisateurs doivent reconnecter GitHub |
| Multi-instance | Remplacer le rate limiter en mémoire par un store distribué (non implémenté) |

---

## SECTION 22 — Glossaire technique et métier

| Terme | Définition | Signification dans le projet | Fichiers / modules |
| --- | --- | --- | --- |
| **Skin** | Configuration de présentation du profil GitHub | Objet métier central : contenu + palette + widgets, rendu en README | `src/lib/skin/**`, table `Skin` |
| **SkinConfig** | Schéma Zod du contenu d'un skin | Structure validée stockée dans `Skin.configuration` | [src/lib/skin/schema.ts](src/lib/skin/schema.ts) |
| **Renderer** | Fonction pure Markdown | `renderReadme(config, profile)` — source unique de l'aperçu et du fichier publié | [src/lib/skin/render.ts](src/lib/skin/render.ts) |
| **Template** | Skin prédéfini | Point de départ parmi 10 | [src/lib/skin/templates.ts](src/lib/skin/templates.ts) |
| **Widget** | Carte dynamique du README | Stats, langages, streak, trophées, activité, visites, badges sociaux | `WIDGET_CATALOG`, `widgetsSchema` |
| **SkinVersion** | Snapshot du README avant publication | Permet restauration du contenu et de la config | table `SkinVersion`, `restoreVersion` |
| **Deployment** | Journal de publication | Succès/échec, commit SHA, dépôt, erreur | table `Deployment` |
| **Theme / ThemeDocument** | Document JSON de présentation | Palette + typographie + composants + bannière + widgets + layout + animations + métadonnées | [src/lib/themes/schema.ts](src/lib/themes/schema.ts), table `Theme` |
| **schemaVersion** | Version du format de thème | Courante `1.1.0` ; `1.x` accepté ; `0.x` migré ; `2.x` rejeté | [src/lib/themes/compat.ts](src/lib/themes/compat.ts) |
| **Composition** | Structure de page | 15 valeurs (`hero-split`, `poster`, `magazine`, `bento`, `terminal`, `hud`, `timeline`, `sidebar`, `stack`, `canvas` + 5 scènes 3D) | [src/lib/themes/catalog.ts](src/lib/themes/catalog.ts), [layout.ts](src/lib/themes/layout.ts) |
| **Preset d'animation / Motion pack** | Jeu d'effets cohérent | `none`, `subtle`, `smooth`, `dynamic`, `cinematic`, `extreme` | [catalog.ts](src/lib/themes/catalog.ts), [animations.ts](src/lib/themes/animations.ts) |
| **Pages-only** | Non renduable en README | Compositions 3D (`cyber-city`, `orbit`, `glass-depth`, `chrome`, `island`) | [compatibility.ts](src/lib/themes/compatibility.ts) |
| **Theme Mixer** | Fusion déterministe de thèmes | Palette + style + fond + motion, avec notes de conflit | [mixer.ts](src/lib/themes/mixer.ts) |
| **builtin:\<slug\>** | Référence mémoire | Identifiant d'un thème intégré dans les actions et l'export | `themes.ts`, `export/route.ts` |
| **Bundle / ZIP** | Archive exportée | `theme.json` + docs + `site/` statique + `.nojekyll` + assets | [themes/io.ts](src/lib/themes/io.ts) |
| **Profile Audit** | Analyse scorée du profil | 10 catégories pondérées, findings, recommandations, README proposé | [audit/analyze.ts](src/lib/audit/analyze.ts) |
| **README style** | Gabarit de README d'audit | 5 styles nommés (`premium-developer`, …) | [audit/readme.ts](src/lib/audit/readme.ts) |
| **ProfileSnapshot** | Sauvegarde avant écriture GitHub | `kind: profile` (champs du profil) ou `readme` (contenu + SHA) | table `ProfileSnapshot`, `restoreProfileSnapshot` |
| **RepoAudit** | Résultat d'un scan de dépôt | Score, couverture, nombre de findings, rapport JSON | table `RepoAudit` |
| **Project Health** | Module de scan de dépôt | 7 catégories pondérées, checks exécutés/ignorés | [health/scan.ts](src/lib/health/scan.ts) |
| **Coverage (santé)** | Taux de checks réellement exécutés | Affiché à côté du score ; un score nul peut signifier « non exécuté » | `HealthReport.coverage` |
| **FixProposal** | Correctif additif proposé | Fichier à créer (jamais écraser) + commit sur branche + PR | [health/fixes.ts](src/lib/health/fixes.ts) |
| **Marketplace** | Galerie communautaire | Skins publics (`isPublic`) installables | `queries.ts`, `skins.ts` |
| **Installs / Downloads** | Compteurs sociaux | Incrémentés à l'installation d'un skin / téléchargement d'un thème | actions `skins.ts`, `export/route.ts` |
| **Slug** | Identifiant public URL-safe | `Skin.slug`, `Theme.slug` (`@unique`) utilisés dans `/s/…` et `/theme/…` | schéma Prisma |
| **autoSync / One-click sync** | Préférence UI | Ouvre le dialogue de publication après un save ; ne publie jamais automatiquement | `updateSettings`, `SkinEditor` |
| **PKCE** | Proof Key for Code Exchange | `code_verifier` + `code_challenge` S256 pour l'OAuth | `route.ts`, `github.ts` |
| **Session opaque** | Session sans JWT | Token aléatoire 43 caractères stocké en base | `session.ts` |
| **Scopes** | Permissions GitHub | `read:user`, `user:email`, `public_repo`, `user` | `env.githubScopes`, `GitHubConnection.scopes` |
| **Blob SHA** | Empreinte du fichier distant | Détection de conflit avant ``PUT`` | `inspectProfileRepository`, `applyDeployment` |
| **SSRF** | Server-Side Request Forgery | Atténué à l'import (HTTPS, DNS, adresses privées, redirections) | [themes/io.ts](src/lib/themes/io.ts) |
| **revalidatePath** | Invalidation Next.js | Rafraîchit les pages affectées après mutation | actions |
| **htmlLimitedBots** | Option Next 15 | Force les métadonnées dans `<head>` pour les crawlers | [next.config.ts](next.config.ts) |

---

## SECTION 23 — Synthèse globale

### À quoi sert le projet ?

GitSkin (paquet `github-skin-studio`) est un studio web de **personnalisation de profil GitHub**. Il permet de composer un README de profil soigné via une interface visuelle, d'en prévisualiser le rendu, de le publier en un clic contrôlé sur GitHub, de gérer une bibliothèque de thèmes versionnés partageables, et d'auditer la qualité du profil ou d'un dépôt. C'est un SaaS open source (MIT), auto-hébergeable, qui n'écrit jamais rien sur GitHub sans confirmation explicite.

### Comment fonctionne-t-il ?

1. L'utilisateur se connecte via **GitHub OAuth + PKCE** ; le jeton est chiffré (AES-256-GCM) et une **session opaque** est posée en cookie `httpOnly`.
2. Il compose un **skin** (contenu) ou choisit/applique un **thème** (présentation).
3. Le renderer produit le Markdown à partir de `SkinConfig` ; l'aperçu utilise exactement le même code.
4. À la publication, le serveur relit le README distant + son blob SHA, montre le diff, exige une confirmation et committe via l'API Contents. Un conflit SHA bloque l'écriture ; l'ancien README est sauvegardé en `SkinVersion`.
5. Le module d'audit collecte les données GitHub, les score (10 catégories), propose une bio et un README (5 styles) et n'écrit qu'après validation, avec snapshots restaurables.
6. Le module Project Health scanne un dépôt, produit un rapport scoré et propose des fichiers d'hygiène sur une branche + PR, sans modifier de code existant.

### Comment est-il structuré ?

Monolithe **Next.js 15 App Router** : pages et layouts en Server Components, interactivité en Client Components, mutations en Server Actions, quatre Route Handlers, un middleware Edge. Le domaine est isolé dans `src/lib` (skin, thèmes, audit, health) sans dépendance à React ni Prisma. La persistance est un **PostgreSQL** unique modélisé par **Prisma 7** (14 modèles).

### Quelles sont ses fonctionnalités ?

Éditeur de skin (5 onglets), aperçu GitHub fidèle, 10 templates, 7 widgets, README builder avec snippets et IA optionnelle, publication avec diff et sauvegarde, bibliothèque de 101 thèmes + builder + versions + autosave + import/export + mixer, galerie communautaire avec likes/notes/installs/downloads, pages publiques `/s/<slug>` et `/theme/<slug>`, Profile Audit (10 catégories, 5 styles, snapshots), Project Health (7 catégories, correctifs + PR), 9 langues dont l'arabe RTL, SEO complet (metadata, JSON-LD, sitemap, robots).

### Quelles technologies utilise-t-il ?

Next 15.5 / React 19.3 / TypeScript 5.9 strict / Tailwind 3.4 + primitives Radix / PostgreSQL + Prisma 7.10 + `@prisma/adapter-pg` / Zod 3.25 / i18next 27 / react-markdown + rehype-sanitize / jszip / framer-motion / sonner / Vitest 3.

### Comment communiquent les différentes parties ?

Client → Server Actions (mutations) et Route Handlers (OAuth, IA, export) ; Server Components → Prisma et `lib/*` ; `lib/github` → API REST GitHub ; `lib/ai` → endpoint compatible OpenAI ; `lib/health/osv` → OSV. Les images des README sont chargées directement par le navigateur du visiteur depuis des services publics (shields, readme-stats, komarev…).

### Où sont stockées les données ?

- **PostgreSQL** : utilisateurs, connexions GitHub, sessions, skins, versions, déploiements, thèmes, likes, notes, audits, snapshots, scans.
- **`public/`** : assets statiques et JSON Schema.
- **`localStorage`** : langue + brouillon de thème (`gss-theme-draft:<id>`).
- **GitHub** : le README publié et, si l'utilisateur le demande, un dépôt de thème (`theme.json`).
- Aucun stockage objet, aucun CDN d'assets applicatif.

### Comment les utilisateurs interagissent-ils ?

Via le navigateur : landing publique, connexion GitHub, dashboard 18 routes, éditeurs (skin, README, thèmes), dialogues de confirmation, toasts de résultat. Les visiteurs non connectés consultent la landing, la documentation, les pages publiques de skins et de thèmes (avec like/note/import/export si connectés).

### Comment est-il déployé ?

Cible déclarée : **Vercel** (Next.js) + **PostgreSQL managé**, avec GitHub OAuth configuré sur le domaine canonique. Aucun Dockerfile, aucune CI, aucun environnement de staging versionné. La validation pré-déploiement est un script manuel (`npm run deploy:check`), et le schéma est appliqué par `npm run db:deploy` (migrations versionnées).

### Comment le maintenir ?

- Faire évoluer le schéma avec une migration versionnée (`npm run db:migrate`), appliquée par `npm run db:deploy`.
- Lancer `npm test`, `npm run typecheck`, `npm run i18n:check`, `npm run deploy:check` avant livraison.
- Respecter les frontières de modules (domaine pur sans React/Prisma).
- Remplacer le rate limiter mémoire par un store partagé avant tout déploiement multi-instance.
- Garder le contrat de thème stable : toute évolution passe par `schemaVersion` + migration (`compat.ts`) + mise à jour de `public/theme.schema.json` et `THEME_FORMAT.md`.
- Surveiller les quotas de l'API GitHub (les modules audit/health font plusieurs appels par opération) et la taille des scans.

---

## ANNEXE — Incohérences et points d'attention

> Cette annexe recense les écarts entre documentation, configuration et code observés pendant l'analyse. Aucun de ces points n'a été corrigé (contrainte de mission).

| # | Incohérence / risque | Preuve | Impact | Statut |
| --- | --- | --- | --- | --- |
| 1 | `AUTH_SECRET` est exigé (`assertServerConfig`, `deploy:check`) mais **jamais utilisé** dans le code : les sessions sont des tokens aléatoires non signés | `src/lib/env.ts` (lecture seule), `src/lib/session.ts` (token aléatoire) | Variable obligatoire sans effet ; lecteur induit en erreur sur la nature de la session | CONFIRMÉ |
| 2 | `.env.example` documente `AUTH_SECRET` comme « Session signing secret » alors que la session n'est jamais signée | [.env.example](.env.example) ligne 31 vs `src/lib/session.ts` | Le commentaire entretient la confusion de l'item 1 | CONFIRMÉ |
| 3 | README exige « Node.js 20+ », `package.json` exige `22.x` | README § Requirements vs `engines` | Un environnement Node 20 passerait la doc mais pas `engines` | CONFIRMÉ |
| 4 | README annonce « 12 dashboard pages » ; il y en a **18** | README vs `src/app/dashboard/**/page.tsx` | Documentation obsolète | CONFIRMÉ |
| 5 | README cite `@octokit/rest`-compatible ; aucune dépendance octokit | README § Stack ; `package.json` | Compréhension erronée de la couche GitHub | CONFIRMÉ |
| 6 | `LocaleAttributes` est exporté mais importé nulle part | `src/components/i18n/locale-attributes.tsx` | Code mort | CONFIRMÉ |
| 7 | `@radix-ui/react-dropdown-menu` déclaré mais jamais importé | `package.json`, aucun import | Dépendance inutilisée | CONFIRMÉ |
| 8 | `formatDate`/`timeAgo` (`src/lib/utils.ts`) sont codés en `en-US`/`en` et utilisés sur des pages traduites | `deployments`, `integration`, `theme/[slug]`, `version-row`, `theme-library-card` | Dates non localisées malgré i18n | CONFIRMÉ |
| 9 | Aucun ESLint/Prettier alors que des commentaires `eslint-disable-next-line` existent | `src/app/dashboard/page.tsx`, `github-preview.tsx`, etc. | Lint non reproductible | CONFIRMÉ |
| 10 | Aucun `error.tsx` / `global-error.tsx` | `src/app/**` | Pas de frontière d'erreur applicative personnalisée | CONFIRMÉ |
| 11 | Aucune migration Prisma versionnée | `prisma/` ne contenait que `schema.prisma` | Évolution de schéma destructive possible via `db push` | CORRIGÉ en M2 (`prisma/migrations/0_init`, `1_indexes`) |
| 12 | `ARCHITECTURE.md` décrit une architecture **cible** (frontend statique + API) alors que le code est un monolithe Next.js | `ARCHITECTURE.md` § Target / Current status | Risque de confusion pour un nouveau développeur | CONFIRMÉ (le document le précise lui-même) |
| 13 | Rate limiting en mémoire (Map) | `src/lib/rate-limit.ts` | Inefficace en multi-instance/serverless froid | CONFIRMÉ (documenté comme limite) |
| 14 | Le middleware ne vérifie que le **format** du cookie | `src/middleware.ts` | Un cookie forgé au bon format atteint le layout (rejeté ensuite) | CONFIRMÉ |
| 15 | Le README mentionne « 10 templates » : exact ; mais les `tags` d'un template peuvent référencer des technologies absentes du catalogue (`c`, `vim`, `pnpm`), silencieusement filtrées au rendu | `src/lib/skin/templates.ts` vs `TECH_CATALOG` | Badges manquants sans erreur | CONFIRMÉ (filtré par `techById` retournant `undefined`) |
| 16 | `check-i18n` exigerait 100 % de clés ; les catalogues mesurés ont 279–284 clés brutes pour 280 en référence | `src/i18n/locales/*.json` | Écart expliqué par les formes plurielles, à confirmer par `npm run i18n:check` | PARTIEL (script non exécuté) |
| 17 | Aucune politique de confidentialité ou de CGU en page dédiée | `/docs#privacy` renvoie vers une section de docs | Exigence légale non couverte par une page dédiée | CONFIRMÉ |
| 18 | `prisma.config.ts` laisse `url: ""` si `DATABASE_URL` est absente | commentaire explicite dans le fichier | `generate` fonctionne, les commandes connectées échouent volontairement | CONFIRMÉ (intentionnel) |
| 19 | `next-env.d.ts` et `tsconfig.tsbuildinfo` présents à la racine | racine du dépôt | Artefacts locaux (ignorés par Git) | CONFIRMÉ |
| 20 | Le rendu de la landing dépend de cookies (`getCurrentUser`) sans `dynamic` explicite | `src/app/page.tsx` | Rendu dynamique implicite, non documenté | DÉDUIT |
| 21 | Aucun `hreflang`/URL par langue malgré 9 locales | `src/i18n/*` | Une seule version indexable ; comportement voulu ou non, non documenté | CONFIRMÉ / intention non documentée |
| 22 | Dépendance à des services d'images tiers (disponibilité, rate limits) pour les widgets | `src/lib/skin/render.ts` | README publié dépendant de tiers | CONFIRMÉ (documenté dans README § Known limitations) |

### Éléments non vérifiables depuis le dépôt

| Élément | Raison |
| --- | --- |
| Déploiement Vercel réel, domaine, certificat | Aucun accès externe |
| Contenu réel de `.env` (volontairement non lu) | Secrets |
| Création/validité de l'OAuth App GitHub | Nécessite le compte GitHub |
| Quotas et comportement réels de Z.ai et OSV | Services externes |
| Résultat de `npm run build`, `npm run typecheck`, `npm run i18n:check`, `npm run deploy:check` | Non exécutés dans cette analyse (seul `npm test` l'a été) |
| Comportement runtime des Server Actions sous charge | Nécessite une exécution et une base |

### Méthode d'analyse employée

1. **Exploration** : inventaire exhaustif via `find`/`ls` (236 fichiers suivis, 235 fichiers projet) et lecture de tous les fichiers de configuration.
2. **Analyse** : lecture intégrale des modules `src/lib/**`, `src/server/actions/**`, `src/app/**` (pages, layouts, routes), `src/components/**`, `src/i18n/**`, `scripts/**`, `prisma/schema.prisma` ; greps ciblés pour les fichiers > 800 lignes (`theme-builder`, `skin-editor`, `builtin`, `three-d`, `animations`, `site`, `layout`, `analyze`, `scan`).
3. **Vérification croisée** : cohérence README ↔ code ↔ variables ↔ tests ; comptage des thèmes (51 + 50), des locales et des clés, des routes (18 sous `/dashboard`), des widgets (7), des technologies (40).
4. **Exécution** : `npm test` (seule commande exécutée modifiant l'état : elle n'écrit que dans le cache de Vitest).
5. **Rédaction** : ce document, sans modification d'aucun fichier source.












