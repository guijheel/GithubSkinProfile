# Audit initial — GitSkin / GitHub Skin Studio

Date : 2026-12-04  
Périmètre : application Next.js dans `D:\claude\GithubSkin`, branche `main`.  
Nature : audit défensif, non destructif, suivi de corrections et de vérifications locales.

> **État Git de référence.** Le dépôt distant ne contient qu'un `README.md` suivi ; le reste du projet est actuellement non suivi (`git status`). Il n'existe donc pas de baseline Git complète permettant un diff exhaustif. La liste des fichiers de `MODIFIED_FILES.md` est reconstituée à partir des interventions réalisées pendant cet audit.

## 1. Stack et versions

| Élément | Version / choix |
|---|---|
| Framework | Next.js 15.5.29, App Router |
| UI | React 19.3.1, React DOM 19.3.1 |
| Langage | TypeScript 5.9.2, `strict` |
| Runtime | Node.js 22.22.0 (`.nvmrc`/`engines` 22.x) |
| Base de données | PostgreSQL via Prisma 7.10.1 et `@prisma/adapter-pg` |
| Styles | Tailwind CSS 3.4.19, PostCSS 8.5.x |
| Tests | Vitest 3.2.7 |
| Validation | Zod 3.25.x |
| UI primitives | Radix UI, `class-variance-authority`, `tailwind-merge` |
| Animation | `framer-motion`, CSS généré pour les thèmes |
| Auth | GitHub OAuth (PKCE), sessions en base, cookie `gss_session` |
| Déploiement | Node / Vercel-compatible, `scripts/check-deploy.mjs` |

## 2. Architecture observée

- **App Router** avec Server Components par défaut.
- **Server Actions** pour les mutations dashboard (`src/server/actions/`).
- **Route Handlers** pour OAuth, export ZIP, génération IA et healthcheck.
- **Prisma** comme unique accès à PostgreSQL ; pas de SQL brut applicatif.
- **Middleware** limité à `/dashboard/:path*` pour la présence d'un cookie de session.
- **i18n** par cookie, 9 locales (`ar`, `de`, `en`, `es`, `fr`, `it`, `ja`, `pt`, `zh`), sans préfixe d'URL.
- **Rendu Markdown** avec `react-markdown`, `remark-gfm`, `rehype-raw` et `rehype-sanitize`.
- **Génération de sites de thèmes** HTML/CSS autonomes, sans JavaScript, dans un iframe `sandbox`.

### Routes publiques

| Route | Rôle | Indexation |
|---|---|---|
| `/` | landing marketing | index, follow |
| `/docs` | documentation | index, follow |
| `/login` | connexion GitHub | noindex, nofollow |
| `/s/[slug]` | skin publique | index si la skin est publique |
| `/theme/[slug]` | thème public | index si le thème est public |
| `/robots.txt` | directives crawlers | public |
| `/sitemap.xml` | sitemap dynamique | public, revalidation 1 h |
| `/theme.schema.json` | JSON Schema public | public |
| `/manifest.webmanifest` | manifest PWA | public |

### Routes privées / API

- `/dashboard/*` : protéger par middleware, redirection vers `/login`.
- `/api/auth/github` et `/api/auth/github/callback` : OAuth.
- `/api/themes/[id]/export` : export ZIP authentifié et limité.
- `/api/ai/readme` : génération IA, corps limité, authentifiée.
- Les routes `/dashboard` et `/api` sont exclues de l'indexation (`robots.txt`, `X-Robots-Tag`).

## 3. Modèle de données

Modèles Prisma : `User`, `GitHubConnection`, `Session`, `Skin`, `SkinVersion`, `Deployment`, `Theme`, `ThemeVersion`, `ThemeLike`, `ThemeRating`, `SkinLike`, `ProfileAudit`, `RepoAudit`, `ProfileSnapshot`.

Constats :

- jetons GitHub stockés via `GitHubConnection` et chiffrés en AES-256-GCM (`src/lib/crypto.ts`, clé `TOKEN_ENCRYPTION_KEY` de 32 octets) ;
- sessions avec expiration à 30 jours ;
- aucune migration de schéma effectuée pendant cet audit.

## 4. Authentification et autorisations

- OAuth GitHub avec `state` aléatoire, cookie `httpOnly`, PKCE (`code_verifier`/`code_challenge`).
- Cookie de session `gss_session` : `httpOnly`, `sameSite=lax`, `secure` en production, 30 jours.
- Jeton de session : 32 octets aléatoires encodés base64url, vérifiés par format avant requête DB.
- Le middleware ne constitue pas une autorisation à lui seul : les Server Actions et routes sensibles doivent revalider l'utilisateur côté serveur.
- `AUTH_SECRET` est déclaré et validé au démarrage mais n'est pas consommé par le code de session actuel (les jetons sont opaques et stockés en base). C'est une dette de configuration, pas une faille directe.

## 5. Intégrations et surfaces externes

- GitHub API / OAuth.
- API OpenAI-compatible `ZAI_API_BASE` pour la génération de README.
- OSV pour le scan de dépendances.
- Images distantes README (shields.io, github-readme-stats, etc.).
- Import de thème distant HTTPS avec protections SSRF, limite 200 Ko, redirections revalidées.

## 6. Problèmes détectés avant correction

### SEO / indexation

- Metadata Next parfois streamée hors `<head>` pour certains crawlers.
- Sitemap et robots à centraliser / sécuriser.
- Absence de canonicals, OG/Twitter et JSON-LD complets sur les pages publiques.
- `/login` et dashboard à exclure explicitement de l'indexation.
- Risque de second H1 dans les README de démonstration.

### Sécurité

- Open redirect via `?next=//evil.example` dans le flux OAuth.
- Dépendances inutilisées et vulnérables (`openssl`, `@octokit/rest`).
- Erreurs DB/driver renvoyées au client dans certains actions/routes.
- Rate limit sans nettoyage mémoire, pas de limite sur le corps de l'endpoint IA, export non limité.
- Jeton de session non validé avant la requête DB.
- Absence de `Cache-Control: no-store` sur les réponses OAuth.
- Noms de fichiers ZIP et branches GitHub non assainis.
- Origine de redirection OAuth dépendante du Host de la requête.
- Absence de CSP et de plusieurs headers de sécurité.

### Performance / accessibilité / qualité

- Contrastes insuffisants sur textes secondaires et boutons.
- Liens Markdown non distinguables autrement que par la couleur.
- Absence de `prefers-reduced-motion` pour le défilement fluide.
- Bundle initial perfectible (`unused-javascript` ~81 KiB sur la landing).
- Pas d'ESLint installé/configuré, pas de lint script.
- Pas de tests E2E ni de CI.
- Composants volumineux (`theme-builder.tsx` 1 609 lignes, `skin-editor.tsx` 1 056 lignes).

## 7. Ce qui n'a pas été modifié

- Design, structure visuelle et fonctionnalités.
- Schéma Prisma, données et migrations.
- Flux d'authentification (hors validation de redirection et format de jeton).
- Aucun secret, aucune rotation, aucun déploiement, aucun commit.

## 8. Limites de l'audit

- Aucune URL de production, donc pas de Google Search Console, PageSpeed Insights terrain, Screaming Frog ni Schema Validator externe.
- Base locale vide en données publiques : les routes `/s/[slug]` et `/theme/[slug]` n'ont pas pu être testées avec un contenu réel.
- Dashboard non testé de bout en bout : nécessite une session GitHub réelle.
- Les mesures Lighthouse sont des mesures labo locales, pas des données terrain (CrUX).
