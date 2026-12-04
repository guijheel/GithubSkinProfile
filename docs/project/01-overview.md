# 01 — Vue d’ensemble du projet

## Identité

| Élément | Valeur constatée dans le code |
| --- | --- |
| Nom produit | **GitSkin** / **GitHub Skin Studio** |
| Nom du package | `github-skin-studio` (`package.json`) |
| Version du package | `0.1.0` |
| Nature | Application web SaaS open source, full-stack, mono-dépôt Next.js |
| Licence | MIT (`LICENSE`, `package.json`) |
| Site / dépôt de référence | non codé en dur ; liens de pied de page fournis par variables d’environnement (`src/lib/site-links.ts`) |
| Public cible | développeurs, mainteneurs open source, étudiants, freelances et profils techniques souhaitant soigner leur profil GitHub |

## Objectif principal

GitSkin permet de **concevoir, prévisualiser et publier un README de profil GitHub** sans écrire de Markdown à la main. L’application transforme une configuration visuelle (identité, palette, en-tête, widgets, badges, sections) en un fichier `README.md` conforme au rendu GitHub, puis le commit dans le dépôt spécial `<username>/<username>` via l’API REST GitHub.

Le projet ne modifie pas l’interface de GitHub : GitHub n’autorise pas de CSS personnalisé sur les profils. GitSkin agit sur la surface réellement contrôlable, c’est-à-dire le README du profil et les images qu’il contient (bannières, badges, cartes de statistiques).

## Concept

Le produit repose sur quatre couches complémentaires :

1. **Skin** — modèle de contenu du profil (`SkinConfig`) : identité, thème, en-tête, à propos, widgets, stack technique, sections libres, pied de page, Markdown personnalisé.
2. **Theme** — document JSON portable (`ThemeDocument`) décrivant uniquement la présentation : couleurs, composition, typographie, composants, bannière, animations, variables CSS avancées.
3. **Rendu** — `renderReadme()` produit le Markdown publié ; `buildThemeSite()` produit une démo statique sans JavaScript destinée à GitHub Pages.
4. **Publication** — inspection du dépôt de profil, diff, confirmation explicite, sauvegarde de l’ancien README dans `SkinVersion`, commit via l’API Contents.

La séparation est volontaire : **un thème ne possède jamais le contenu du profil**. Appliquer un thème remplace la présentation (couleurs, séparateur, variante d’en-tête, bannière) et conserve les textes, réseaux sociaux, sections, widgets et pied de page existants (`src/lib/themes/apply.ts`).

## Vision

Le dépôt décrit une vision en deux temps :

- **Aujourd’hui** : application Next.js full-stack, avec pages rendues côté serveur, Server Actions, sessions cookie, Prisma et OAuth GitHub.
- **Cible architecturale** (`ARCHITECTURE.md`) : frontend React statique hébergé sur GitHub Pages, adossé à une API externe propriétaire de l’OAuth, des jetons chiffrés, de Prisma, de l’IA et de la publication GitHub. Le contrat JSON de thème constitue la frontière stable entre les deux.

Cette migration n’est pas réalisée : le code actuel n’est pas exportable statiquement, car il dépend des Server Actions, des cookies, du middleware, des routes dynamiques et de Prisma.

## Problématique

Créer un README de profil GitHub soigné demande de connaître Markdown, les services de badges tiers, les paramètres de couleurs des cartes de statistiques et les contraintes de rendu GitHub. Les utilisateurs doivent assembler plusieurs services (`github-readme-stats`, `streak-stats`, `shields.io`, `komarev`, etc.), gérer des URLs, puis publier manuellement. GitSkin centralise cette complexité dans un éditeur visuel, un aperçu fidèle et un flux de publication contrôlé.

## Fonctionnalités principales réellement présentes

| Domaine | Fonctionnalité | Point d’entrée |
| --- | --- | --- |
| Authentification | OAuth GitHub Authorization Code + PKCE S256, state, session opaque en base | `/api/auth/github`, `/login` |
| Éditeur de skin | Identité, thème, en-tête, widgets, contenu, aperçu GitHub | `/dashboard/editor/[id]` |
| Modèles | 10 modèles de skins prêts à l’emploi | `/dashboard/templates` |
| Widgets | 7 widgets README activables individuellement, 40 technologies en badges | `/dashboard/widgets` |
| Constructeur README | Barre d’extraits Markdown, aperçu, vue brute, sauvegarde | `/dashboard/readme-builder` |
| Générateur IA | Brouillon de README via endpoint compatible OpenAI (Z.ai par défaut), rate-limité | `/api/ai/readme` |
| Publication | Création du dépôt de profil si absent, diff, confirmation, SHA attendu, sauvegarde | `/dashboard/deployments`, `applyDeployment` |
| Historique | Versions du README, restauration, suppression | `/dashboard/deployments` |
| Marketplace | skins publics, likes, installation, pages publiques `/s/[slug]` | `/dashboard/marketplace`, `/s/[slug]` |
| Theme Studio | 101 thèmes intégrés (dont 50 en 3D), 18 catégories, 15 compositions, animations CSS, mixeur, import/export | `/dashboard/themes` |
| Audit de profil | 10 catégories pondérées, corrections de bio, 5 styles de README, snapshots | `/dashboard/audit` |
| Santé projet | scan statique GitHub + OSV, scoring, correctifs additifs sur branche + PR | `/dashboard/project-health` |
| Internationalisation | 9 langues, anglais référence, arabe RTL, formatage `Intl` | tous les écrans authentifiés |
| Documentation publique | guide produit, formats, sécurité | `/docs` |

## Utilisateurs et cas d’utilisation

- **Développeur individuel** : partir d’un modèle, ajuster les couleurs et les widgets, publier son README en un clic.
- **Mainteneur open source** : mettre en avant des projets réels, badges de stack, statistiques et liens sociaux.
- **Créateur de thèmes** : construire un thème en JSON ou visuellement, l’exporter en JSON/ZIP, le publier dans la galerie communautaire.
- **Recruteur / visiteur** : consulter une skin publique (`/s/<slug>`) ou un thème public (`/theme/<slug>`) sans compte.
- **Développeur soucieux de son dépôt** : auditer un dépôt public, lire un rapport pondéré et proposer des correctifs additifs via pull request.

## Fonctionnement général

```mermaid
flowchart LR
  A[Visiteur] --> B[Landing / login]
  B --> C[OAuth GitHub + PKCE]
  C --> D[Session opaque + jeton chiffré]
  D --> E[Dashboard]
  E --> F[Choisir un modèle ou un thème]
  F --> G[Éditer SkinConfig]
  G --> H[renderReadme]
  H --> I[Aperçu GitHub]
  I --> J[Diff + confirmation]
  J --> K[API Contents GitHub]
  K --> L[Dépôt username/username]
  J --> M[SkinVersion + Deployment]
```

## Environnement d’utilisation

- **Runtime** : Node.js `22.x` (`engines`), navigateur moderne avec JavaScript pour l’éditeur et les dialogues.
- **Base** : PostgreSQL accessible par le client Prisma 7 via l’adaptateur `@prisma/adapter-pg`.
- **Déploiement** : Next.js standard (Vercel décrit dans `DEPLOYMENT.md`), runtime Node obligatoire pour l’OAuth, Prisma et `node:crypto`.
- **Services externes** : API GitHub, OSV.dev pour les dépendances, services publics d’images README, fournisseur IA compatible OpenAI lorsque `ZAI_API_KEY` est défini.
- **Hors périmètre** : exécution de code des dépôts scannés, CSS personnalisé sur GitHub, export statique de la plateforme complète.

## Chiffres structurants vérifiés

| Mesure | Valeur |
| --- | --- |
| Fichiers TypeScript/TSX applicatifs (hors `src/generated`) | 162 |
| Lignes TypeScript/TSX applicatives | 29 443 |
| Fichiers dans `src/app` | 37 |
| Fichiers de composants | 51 |
| Modèles Prisma | 14 |
| Thèmes intégrés | 101 (`BUILTIN_THEMES`, dont 50 thèmes 3D) |
| Catégories de thèmes | 18 (`THEME_CATEGORIES`) |
| Compositions de mise en page | 15 (`THEME_COMPOSITIONS`) |
| Modèles de skins | 10 (`SKIN_TEMPLATES`) |
| Technologies en badges | 40 (`TECH_CATALOG`) |
| Widgets | 7 (`WIDGET_CATALOG`) |
| Langues | 9 |
| Tests | 22 fichiers `*.test.ts`, 133 tests au dernier passage documenté |

> La landing et la page de documentation lisent désormais `BUILTIN_THEME_COUNT` : les chiffres affichés restent alignés sur `BUILTIN_THEMES`, qui en contient 101.

## Ce que le projet n’est pas

- Ce n’est pas un outil de modification de l’interface GitHub.
- Ce n’est pas un générateur de site de profil hébergé : il produit un README et, pour les thèmes, une démo statique exportable.
- Ce n’est pas un scanner dynamique : l’audit de dépôt est statique et n’exécute jamais le code.
- Ce n’est pas une application multi-tenant avec rôles administrateur : il n’existe pas de modèle de rôle ni d’écran d’administration.
