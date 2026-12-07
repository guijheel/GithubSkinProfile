# 03 — Architecture et organisation du code

## Architecture applicative actuelle

GitSkin est un **monolithe Next.js full-stack**. Les pages, les Server Actions, les route handlers, l’accès Prisma et les moteurs de rendu vivent dans le même déploiement.

```mermaid
flowchart TB
  subgraph Navigateur
    RSC[Pages rendues serveur]
    CC[Composants clients]
    LS[(localStorage : langue, brouillons)]
  end

  subgraph Next["Application Next.js 15"]
    MW[middleware.ts<br/>Protection /dashboard]
    PAGES[src/app/**/page.tsx]
    LAYOUT[layout.tsx + dashboard/layout.tsx]
    SA[src/server/actions/*]
    RH[src/app/api/**/route.ts]
    Q[src/lib/queries.ts<br/>src/lib/themes/queries.ts]
    DOMAIN[src/lib/skin<br/>src/lib/themes<br/>src/lib/audit<br/>src/lib/health]
    AUTH[src/lib/session.ts<br/>src/lib/github.ts]
  end

  subgraph Données
    PG[(PostgreSQL)]
  end

  subgraph Externe
    GH[GitHub REST]
    OSV[OSV.dev]
    AI[Z.ai / compatible OpenAI]
    IMG[Services d'images README]
  end

  RSC --> MW
  CC --> SA
  RSC --> Q
  PAGES --> Q
  PAGES --> SA
  Q --> PG
  SA --> PG
  SA --> DOMAIN
  SA --> AUTH
  RH --> AUTH
  RH --> PG
  AUTH --> GH
  DOMAIN --> GH
  DOMAIN --> OSV
  RH --> AI
  PAGES --> IMG
```

## Responsabilités par couche

| Couche | Dossiers | Responsabilité | Dépendances autorisées constatées |
| --- | --- | --- | --- |
| Entrée HTTP / UI | `src/app/` | routes, pages, metadata, layouts, route handlers | `components`, `lib`, `server/actions`, `i18n` |
| Composants | `src/components/` | présentation, interactions locales, appels aux Server Actions | `lib`, `server/actions`, `i18n`, primitives UI |
| Application | `src/server/actions/` | cas d’usage, autorisation, validation, orchestration | `lib`, Prisma, GitHub, rendu |
| Domaine Skin | `src/lib/skin/` | modèle de contenu, catalogue, modèles, rendu README | Zod, utilitaires, aucun Prisma |
| Domaine Theme | `src/lib/themes/` | contrat JSON, migrations, built-ins, compositions, animations, import/export, site statique | Zod, JSZip, `node:dns/promises` et `node:net` pour l’import distant, aucun Prisma sauf `queries.ts` |
| Domaine Audit | `src/lib/audit/` | collecte GitHub, scoring, corrections, styles README | API GitHub, Skin renderer |
| Domaine Santé | `src/lib/health/` | collecte bornée, règles statiques, OSV, scoring, correctifs | API GitHub, OSV, API GitHub Git/Contents/Pulls |
| Accès données | `src/lib/queries.ts`, `src/lib/themes/queries.ts`, `src/lib/db.ts` | lecture typée pour les pages | Prisma |
| Sécurité transverse | `src/lib/session.ts`, `session-cookie.ts`, `crypto.ts`, `env.ts`, `rate-limit.ts`, `redirects.ts`, `request-ip.ts` | session, chiffrement, configuration, limites, redirections | Node crypto, Prisma |
| Intégrations | `src/lib/github.ts`, `ai.ts`, `health/osv.ts` | clients HTTP | `fetch` |
| Internationalisation | `src/i18n/` | catalogues, résolution serveur, provider client, formatage | i18next, `Intl` |

## Arborescence détaillée et commentée

```text
.
├── prisma/
│   └── schema.prisma              # 14 modèles PostgreSQL, client généré hors dépôt
├── public/
│   ├── theme.schema.json          # JSON Schema public du contrat thème
│   ├── favicon.ico
│   └── branding/                  # logos, icônes PWA, image Open Graph
├── scripts/
│   ├── check-deploy.mjs           # préflight Vercel (URL, base, secrets, scopes)
│   └── check-i18n.mjs             # parité des catalogues, écrit i18n-report.json
├── src/
│   ├── middleware.ts              # redirige /dashboard/* sans cookie de session
│   ├── app/
│   │   ├── layout.tsx             # <html lang/dir>, métadonnées globales, footer, toasts
│   │   ├── page.tsx               # landing marketing + aperçu live + FAQ + JSON-LD
│   │   ├── globals.css            # tokens, composants CSS, rendu Markdown GitHub
│   │   ├── not-found.tsx          # page 404
│   │   ├── robots.ts              # /robots.txt
│   │   ├── sitemap.ts             # /sitemap.xml (revalidate 3600)
│   │   ├── manifest.ts            # /manifest.webmanifest
│   │   ├── docs/page.tsx          # documentation publique
│   │   ├── login/page.tsx         # connexion OAuth + erreurs + configuration manquante
│   │   ├── s/[slug]/page.tsx      # skin publique
│   │   ├── theme/[slug]/page.tsx  # thème communautaire public
│   │   ├── api/
│   │   │   ├── auth/github/route.ts
│   │   │   ├── auth/github/callback/route.ts
│   │   │   ├── ai/readme/route.ts
│   │   │   └── themes/[id]/export/route.ts
│   │   └── dashboard/
│   │       ├── layout.tsx         # sidebar + topbar + provider i18n, noindex
│   │       ├── loading.tsx        # squelettes
│   │       ├── page.tsx           # vue d'ensemble
│   │       ├── audit/             # audit de profil
│   │       ├── deployments/       # déploiements + versions
│   │       ├── editor/page.tsx    # redirection vers la skin active
│   │       ├── editor/[id]/       # éditeur de skin
│   │       ├── integration/       # état de la connexion GitHub
│   │       ├── marketplace/       # skins publiques
│   │       ├── project-health/    # santé de dépôt
│   │       ├── readme-builder/    # éditeur de Markdown
│   │       ├── settings/          # compte, langue, auto-sync, zone sensible
│   │       ├── skins/             # bibliothèque de skins
│   │       ├── templates/         # modèles
│   │       ├── themes/            # bibliothèque de thèmes
│   │       ├── themes/[id]/       # constructeur de thème
│   │       ├── themes/import/     # import JSON/ZIP/URL/GitHub
│   │       ├── themes/mixer/      # mixeur de thèmes
│   │       ├── themes/new/        # nouveau thème
│   │       └── widgets/           # catalogue et activation des widgets
│   ├── components/
│   │   ├── ui/                    # button, card, badge, input, dialog, label, tabs, switch, skeleton
│   │   ├── dashboard/             # sidebar, topbar, cartes, actions, formulaires
│   │   ├── editor/                # skin-editor, readme-builder, champs, dialogue IA
│   │   ├── themes/                # builder, mixer, preview, import, cartes, actions publiques
│   │   ├── audit/                 # tableau de bord d'audit
│   │   ├── health/                # tableau de bord de santé
│   │   ├── i18n/                  # sélecteur de langue, attributs de locale
│   │   ├── landing/               # démo live de la landing
│   │   ├── public/                # bouton d'installation d'une skin publique
│   │   ├── seo/                   # JSON-LD
│   │   ├── footer/                # retour en haut
│   │   ├── icons/                 # icône GitHub
│   │   ├── github-preview.tsx     # aperçu README façon GitHub
│   │   ├── markdown.tsx           # rendu Markdown sanitizé
│   │   ├── markdown.test.ts
│   │   ├── logo.tsx
│   │   ├── reveal.tsx             # animation d'apparition
│   │   ├── site-header.tsx
│   │   ├── site-footer.tsx
│   │   └── template-thumbnail.tsx
│   ├── i18n/
│   │   ├── config.ts              # locales, directions, négociation Accept-Language
│   │   ├── resources.ts           # map statique des catalogues
│   │   ├── create.ts              # fabrique d'instance i18next
│   │   ├── server.ts              # résolution cookie → en-tête → anglais
│   │   ├── provider.tsx           # provider client, changement de langue
│   │   ├── format.ts              # formatage Intl
│   │   ├── coverage.ts            # couverture par langue
│   │   ├── i18next.d.ts           # typage des clés
│   │   └── locales/*.json         # 9 catalogues
│   ├── lib/
│   │   ├── ai.ts
│   │   ├── crypto.ts
│   │   ├── db.ts
│   │   ├── diff.ts
│   │   ├── env.ts
│   │   ├── github.ts
│   │   ├── queries.ts
│   │   ├── rate-limit.ts
│   │   ├── redirects.ts
│   │   ├── request-ip.ts
│   │   ├── seo.ts
│   │   ├── session.ts
│   │   ├── session-cookie.ts
│   │   ├── site-links.ts
│   │   ├── skin/
│   │   ├── themes/
│   │   ├── audit/
│   │   ├── health/
│   │   ├── markdown/demote-h1.ts
│   │   └── utils.ts
│   ├── server/actions/
│   │   ├── account.ts
│   │   ├── audit.ts
│   │   ├── deploy.ts
│   │   ├── health.ts
│   │   ├── skins.ts
│   │   └── themes.ts
│   └── generated/prisma/          # client Prisma généré, non versionné
├── next.config.ts
├── tailwind.config.ts
├── postcss.config.mjs
├── tsconfig.json
├── vitest.config.ts
├── prisma.config.ts
├── package.json
├── README.md
├── ARCHITECTURE.md
├── THEME_FORMAT.md
├── I18N.md
├── PROFILE_AUDIT.md
├── PROJECT_HEALTH.md
└── DEPLOYMENT.md
```

## Flux de données principal

```mermaid
sequenceDiagram
  participant U as Utilisateur
  participant P as Page éditeur
  participant C as SkinEditor (client)
  participant A as updateSkin (Server Action)
  participant D as Prisma
  participant R as renderReadme

  U->>P: ouvre /dashboard/editor/[id]
  P->>D: getSkin(userId, id)
  P-->>C: skin + profil + stats
  U->>C: modifie identité, palette, widgets
  C->>C: renderReadme(config) en mémoire
  U->>C: Ctrl+S ou Save
  C->>A: { id, name, description, config }
  A->>A: requireUser + Zod
  A->>D: update Skin (configuration, colors)
  A-->>C: { ok: true }
  C->>C: toast + router.refresh()
```

## Flux de publication

```mermaid
sequenceDiagram
  participant C as ApplyToGithub
  participant A as prepareDeployment
  participant G as API GitHub
  participant B as applyDeployment
  participant D as Prisma

  C->>A: skinId
  A->>D: vérifie propriété de la skin
  A->>G: GET repo username/username + README
  A-->>C: README actuel, suivant, SHA, diff
  C->>C: affiche diff + confirmation explicite
  C->>B: { skinId, expectedSha, createRepo, confirmed: true }
  B->>G: crée le dépôt si demandé
  B->>G: PUT contents/README.md avec SHA
  B->>D: SkinVersion (ancien contenu) + Deployment + Skin.readme
  B-->>C: URLs du commit et du dépôt
```

## Dépendances entre modules

- `src/lib/skin` ne dépend pas de `src/lib/themes`.
- `src/lib/themes/apply.ts` dépend de `SkinConfig` pour produire une skin, mais le moteur de thème reste sans Prisma ni React.
- `src/lib/themes/queries.ts` est la seule partie du dossier thèmes qui connaît Prisma.
- `src/lib/audit/readme.ts` réutilise le renderer `SkinConfig` pour générer les cinq styles de README.
- `src/server/actions/` est le seul point d’écriture métier ; les pages ne modifient pas la base directement.
- `src/middleware.ts` ne fait qu’un contrôle de forme du cookie ; l’authentification réelle est refaite dans `getCurrentUser()`.

## Conventions structurelles observées

- alias unique `@/*` vers `src/*` ;
- noms de fichiers en kebab-case pour les composants ;
- Server Actions regroupées par domaine ;
- schémas Zod colocalisés avec le domaine (`skin/schema.ts`, `themes/schema.ts`) ;
- tests unitaires à côté du module testé (`*.test.ts`) ;
- pages minces, composants d’interaction séparés ;
- aucune couche « repository » générique : requêtes Prisma nommées dans `queries.ts` ou directement dans les actions.

## Points d’attention structurels factuels

- `src/generated/prisma` est produit par `prisma generate` et ignoré par Git ; il ne doit pas être édité.
- Le schéma est versionné dans `prisma/migrations` et appliqué par `npm run db:deploy` (ou `db:migrate` en développement).
- Le README mentionne une cible GitHub Pages, mais seule la démo statique d’un thème (`site/` dans le ZIP) est réellement exportable sans serveur.
- La landing et certains libellés du dashboard sont en anglais codé en dur, tandis que les écrans authentifiés utilisent i18next ; la coexistence est visible dans `src/app/page.tsx` et `src/app/dashboard/*`.
