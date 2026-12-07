# 12 — Configuration, environnement et déploiement

## Prérequis

| Élément | Version / exigence |
| --- | --- |
| Node.js | `22.x` (`engines` de `package.json`) |
| npm | lockfile `package-lock.json`, `npm ci` recommandé |
| PostgreSQL | base accessible, SSL selon l’hébergeur |
| Compte GitHub | application OAuth pour le client ID/secret |
| Navigateur | JavaScript activé pour l’éditeur, les dialogues et les aperçus |

## Installation locale

```bash
npm install
cp .env.example .env
npm run db:deploy
npm run dev
```

- `npm install` déclenche `postinstall: prisma generate`.
- `npm run db:deploy` exécute `prisma migrate deploy` : le schéma d’une base vierge est construit uniquement par les migrations commitées.
- `npm run db:migrate` (`prisma migrate dev`) crée une nouvelle migration en développement.
- Le serveur de développement écoute par défaut sur `http://localhost:3000`.

## Variables d’environnement

> Les noms sont documentés, jamais les valeurs. Aucun secret réel n’est reproduit ici.

### Obligatoires en production

| Variable | Rôle | Contrainte constatée |
| --- | --- | --- |
| `APP_URL` | origine canonique utilisée par `metadataBase`, canonical, sitemap, robots et callback OAuth | HTTPS, sans slash final, sans chemin |
| `DATABASE_URL` | chaîne PostgreSQL | `postgres://` ou `postgresql://`, `sslmode=require` recommandé, port poolé pour le serverless |
| `GITHUB_CLIENT_ID` | OAuth App GitHub | — |
| `GITHUB_CLIENT_SECRET` | secret OAuth GitHub | secret |
| `AUTH_SECRET` | secret d’application | au moins 32 caractères recommandés |
| `TOKEN_ENCRYPTION_KEY` | clé AES-256-GCM des jetons GitHub | doit décoder en exactement 32 octets (`openssl rand -base64 32`) |

### Optionnelles

| Variable | Rôle | Comportement si absente |
| --- | --- | --- |
| `GITHUB_OAUTH_SCOPES` | scopes demandés | défaut `read:user user:email public_repo` |
| `ZAI_API_KEY` | active le générateur IA | route `/api/ai/readme` renvoie 503 |
| `ZAI_API_BASE` | base compatible OpenAI | défaut `https://api.z.ai/api/paas/v4` |
| `ZAI_MODEL` | modèle | défaut `glm-4.6` |
| `NEXT_PUBLIC_GITHUB_REPO_URL` | lien dépôt du footer | footer sans liens dépôt |
| `NEXT_PUBLIC_GITHUB_SPONSORS_URL` | lien sponsor | lien masqué |
| `NEXT_PUBLIC_BUYMEACOFFEE_URL` | bloc de soutien | bloc masqué |
| `GITHUB_REPO_URL` / `GITHUB_REPOSITORY_URL` | alias serveur du dépôt | ignoré si URL invalide |
| `GITHUB_SPONSORS_URL` | alias serveur du sponsor | ignoré |
| `BUYMEACOFFEE_URL` / `VITE_BUYMEACOFFEE_URL` | alias du lien café | ignoré |
| `VERCEL_ENV` | fourni par Vercel | active `noindex` global en `preview` |
| `NODE_ENV` | fourni par Node/Next | détermine CSP, cookies `Secure`, logs Prisma |

### Règles de sécurité

- Ne jamais placer un secret dans une variable `NEXT_PUBLIC_*` : elle est inlinée dans le bundle client.
- `scripts/check-deploy.mjs` détecte les préfixes publics suspects et les valeurs ressemblant à des secrets.
- `TOKEN_ENCRYPTION_KEY` doit rester stable : la changer rend les jetons existants illisibles et impose une reconnexion GitHub.
- `AUTH_SECRET` et `TOKEN_ENCRYPTION_KEY` doivent être différents entre production et preview.

## Scripts npm

| Script | Commande | Usage |
| --- | --- | --- |
| `dev` | `next dev` | développement |
| `build` | `prisma generate && next build` | build production |
| `start` | `next start` | serveur Node |
| `typecheck` | `prisma generate && tsc --noEmit` | vérification TypeScript |
| `test` | `vitest run` | tests unitaires |
| `i18n:check` | `node scripts/check-i18n.mjs` | parité des traductions |
| `deploy:check` | `node scripts/check-deploy.mjs` | préflight Vercel |
| `postinstall` | `prisma generate` | génération automatique |
| `db:migrate` | `prisma migrate dev` | nouvelle migration en développement |
| `db:deploy` | `prisma migrate deploy` | application des migrations (production, CI) |
| `db:studio` | `prisma studio` | exploration |

## Configuration Next.js

`next.config.ts` :

- `htmlLimitedBots: /.*/` ;
- `poweredByHeader: false` ;
- `reactStrictMode: true` ;
- `images.formats: ["image/avif", "image/webp"]` ;
- domaines d’images distantes autorisés : `avatars.githubusercontent.com`, `github-readme-stats.vercel.app`, `github-readme-streak-stats.herokuapp.com`, `github-profile-trophy.vercel.app`, `github-readme-activity-graph.vercel.app`, `img.shields.io`, `komarev.com` ;
- en-têtes globaux : `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, HSTS ;
- CSP construite par requête dans `src/middleware.ts` (nonce), en production uniquement ; le mode `CSP_REPORT_ONLY=true` la diffuse en `Content-Security-Policy-Report-Only` ;
- cache immutable pour `/branding/*` ;
- `X-Robots-Tag: noindex, nofollow` sur `/dashboard/*` et `/api/*` ;
- `X-Robots-Tag` global en preview Vercel.

### CSP de production

```text
default-src 'self'; base-uri 'self'; object-src 'none';
frame-ancestors 'self'; form-action 'self' https://github.com;
script-src 'self' 'nonce-<frais>' 'strict-dynamic'; style-src 'self' 'unsafe-inline';
img-src 'self' data: blob: https:; font-src 'self' data:;
connect-src 'self'; media-src 'self' https:; frame-src 'self';
upgrade-insecure-requests
```

Le nonce est régénéré à chaque requête et posé sur la requête (`x-nonce`) ; Next y rattache ses scripts inline et `JsonLd` signe le JSON-LD. Les documents de thème générés portent leur propre méta CSP (`default-src 'none'`) et l'aperçu tourne dans une iframe `sandbox=""`.

## Configuration Prisma

- `prisma/schema.prisma` : provider PostgreSQL, generator `prisma-client` vers `src/generated/prisma`.
- `prisma.config.ts` : schéma, dossier de migrations, URL CLI lue depuis `DATABASE_URL` (vide autorisé pour que `generate` fonctionne sans base).
- `src/lib/db.ts` : `PrismaPg` + singleton global en développement.
- Migrations versionnées dans `prisma/migrations` (`0_init` baseline, `1_indexes`) ; `db push` n’est plus utilisé, même en production.
- Le client généré est ignoré par Git et régénéré par `postinstall`, `build` et `typecheck`.

## Configuration TypeScript

- `strict`, `noUncheckedIndexedAccess`, `noEmit`.
- Module `esnext`, résolution `bundler`, cible `ES2022`.
- Alias `@/*` → `src/*`.
- Plugin Next.js.

## Configuration Vitest

- Environnement `node`.
- Fichiers inclus : `src/**/*.test.ts`.
- Alias `@` → `src`.
- Pas de tests de composants DOM (pas de jsdom, pas de Testing Library).

## Configuration Tailwind et PostCSS

- `darkMode: "class"`.
- Contenu : `./src/**/*.{ts,tsx,mdx}`.
- Palette, polices, rayons, ombres, keyframes et animations étendus.
- Aucun plugin Tailwind.
- PostCSS : `tailwindcss` + `autoprefixer`.

## Développement local

1. Créer une base PostgreSQL locale.
2. Renseigner `.env` à partir de `.env.example`.
3. Créer l’OAuth App GitHub avec :
   - Homepage `http://localhost:3000` ;
   - callback `http://localhost:3000/api/auth/github/callback`.
4. `npm run db:deploy`.
5. `npm run dev`.
6. Se connecter via GitHub.

Commandes de vérification :

```bash
npm run typecheck
npm test
npm run i18n:check
npm run build
```

## Déploiement Vercel

| Réglage | Valeur |
| --- | --- |
| Framework | Next.js (auto-détecté) |
| Root directory | `.` |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | vide (défaut Next.js) |
| Node.js | 22.x |
| Branche de production | `main` |
| `vercel.json` | absent, non nécessaire |

Chaque push sur `main` déclenche une production ; les pull requests et autres branches produisent des previews.

### Checklist avant déploiement

```bash
npm run deploy:check
```

Le script :

- charge `.env` si présent sans imprimer les valeurs ;
- vérifie `APP_URL` (HTTPS, non-localhost, origine seule) ;
- vérifie `DATABASE_URL` (PostgreSQL, non-localhost, placeholder, SSL, port) ;
- vérifie `AUTH_SECRET` et `TOKEN_ENCRYPTION_KEY` (32 octets) ;
- vérifie les identifiants OAuth et les scopes ;
- détecte les secrets dans les variables publiques ;
- vérifie les URLs du footer ;
- signale un arbre Git non commité ;
- sort en code 1 si une erreur bloquante est trouvée ;
- ne déploie rien.

### Base de production

1. Créer une base PostgreSQL managée.
2. Utiliser la chaîne **pooled** pour les fonctions serverless.
3. Ajouter `sslmode=require` si nécessaire.
4. Exécuter `npm run db:deploy` avec la `DATABASE_URL` de production ; pour une base créée par l’ancien `db push`, enregistrer d’abord la baseline (`npx prisma migrate resolve --applied 0_init`) puis `db:deploy`.
5. Ne pas lancer `npx prisma@latest` : utiliser la version du projet.

### OAuth en production

- Callback : `https://<domaine>/api/auth/github/callback`.
- GitHub n’accepte qu’une URL de callback par OAuth App : créer une app par environnement ou utiliser un alias stable pour les previews.
- `APP_URL` doit correspondre exactement à l’hôte du callback (protocole et domaine).
- Après ajout du scope `user`, se déconnecter et se reconnecter.

### Domaine personnalisé

Le domaine réel n’est pas connu du dépôt et ne doit pas être inventé. La procédure Vercel/DNS est décrite dans `DEPLOYMENT.md` :

1. ajouter le domaine apex et `www` dans Vercel ;
2. choisir un hôte canonique ;
3. configurer les enregistrements DNS fournis par Vercel ;
4. conserver les enregistrements email (MX, SPF, DKIM, DMARC) ;
5. attendre la validation et le certificat ;
6. aligner `APP_URL` sur l’hôte canonique ;
7. redéployer après un changement d’`APP_URL` : `robots.txt` en dépend et le sitemap est régénéré avec `revalidate = 3600`.

### HTTPS et cookies

- Vercel fournit le certificat.
- `Strict-Transport-Security` est envoyé par l’application.
- Les cookies de session et OAuth sont `Secure` en production.
- Les badges et services d’images générés par le renderer utilisent HTTPS ; le champ `SkinConfig.header.bannerUrl` n’est pas contraint au HTTPS par le schéma et peut donc contenir une URL externe fournie par l’utilisateur.

## Mise en production — étapes

```mermaid
flowchart LR
  A[Code commité] --> B[Push main]
  B --> C[Vercel build]
  C --> D[prisma generate]
  D --> E[next build]
  E --> F[Déploiement]
  F --> G[Variables d'environnement]
  G --> H[db deploy production]
  H --> I[OAuth callback]
  I --> J[Vérifications HTTP]
```

1. Commiter et pousser `main`.
2. Créer/importer le projet Vercel.
3. Renseigner les variables.
4. Créer le schéma en production.
5. Configurer l’OAuth App.
6. Déployer.
7. Vérifier `/`, `/docs`, `/login`, `/dashboard` (redirection), `/robots.txt`, `/sitemap.xml`.
8. Tester une connexion GitHub et une publication.

## Vérifications après déploiement

```bash
curl -I https://<domaine>
curl -I https://www.<domaine>
curl -s https://<domaine>/robots.txt
curl -s https://<domaine>/sitemap.xml
```

Points fonctionnels :

- redirection unique `www` → apex (ou inverse) ;
- `/dashboard` → `/login` sans session ;
- OAuth complet ;
- publication README avec `public_repo` ;
- audit bio avec `user` ;
- scan de dépôt privé avec `repo` si nécessaire ;
- footer et liens conditionnels ;
- page 404 ;
- absence d’erreur Prisma dans les logs Vercel.

## Contraintes et limites d’exploitation

- Runtime Node obligatoire : pas d’Edge pour Prisma, `node:crypto`, OAuth.
- Rate limiter en mémoire, non partagé entre instances.
- Aucun cron, webhook ou scan planifié.
- Aucun stockage objet ni CDN d’uploads.
- Migrations versionnées : toute évolution du schéma passe par `npm run db:migrate` et un fichier commité, appliqué en production par `npm run db:deploy`.
- Aucun fichier `Dockerfile`, `vercel.json` ou workflow CI dans le dépôt.
- Les previews Vercel sont explicitement en `noindex`.
