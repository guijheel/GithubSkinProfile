# 07 — Base de données et structure des données

## Vue d’ensemble

- **SGBD** : PostgreSQL (`provider = "postgresql"`).
- **ORM** : Prisma 7.10.1, client généré dans `src/generated/prisma`.
- **Connexion runtime** : `@prisma/adapter-pg` avec `DATABASE_URL` (`src/lib/db.ts`).
- **Connexion CLI** : `prisma.config.ts`, qui lit `DATABASE_URL` via `dotenv`.
- **Migrations** : `prisma/migrations` (`0_init` baseline, `1_indexes`). Développement : `npm run db:migrate` ; production et CI : `npm run db:deploy`.
- **Identifiants** : `cuid()` pour toutes les clés primaires.
- **14 modèles** : `User`, `GitHubConnection`, `Session`, `Skin`, `SkinVersion`, `Deployment`, `Theme`, `ThemeVersion`, `ThemeLike`, `ThemeRating`, `SkinLike`, `ProfileAudit`, `RepoAudit`, `ProfileSnapshot`.

```mermaid
erDiagram
  User ||--o| GitHubConnection : possède
  User ||--o{ Session : ouvre
  User ||--o{ Skin : crée
  User ||--o{ SkinVersion : enregistre
  User ||--o{ Deployment : publie
  User ||--o{ SkinLike : aime
  User ||--o{ Theme : crée
  User ||--o{ ThemeVersion : versionne
  User ||--o{ ThemeLike : aime
  User ||--o{ ThemeRating : note
  User ||--o{ ProfileAudit : lance
  User ||--o{ RepoAudit : lance
  User ||--o{ ProfileSnapshot : sauvegarde
  Skin ||--o{ SkinVersion : versions
  Skin ||--o{ Deployment : déploiements
  Skin ||--o{ SkinLike : likes
  Theme ||--o{ ThemeVersion : versions
  Theme ||--o{ ThemeLike : likes
  Theme ||--o{ ThemeRating : notes
```

## `User`

Profil local synchronisé depuis GitHub.

| Champ | Type | Contraintes / défaut | Rôle |
| --- | --- | --- | --- |
| `id` | String | `@id`, `cuid()` | identifiant interne |
| `githubId` | Int | `@unique` | identifiant GitHub stable |
| `username` | String | `@unique` | login GitHub, utilisé pour le dépôt de profil |
| `email` | String? | — | email public ou primaire |
| `name` | String? | — | nom affiché |
| `avatar` | String? | — | URL d’avatar |
| `bio` | String? | — | bio GitHub |
| `location` | String? | — | localisation |
| `blog` | String? | — | site web |
| `company` | String? | — | entreprise |
| `twitter` | String? | — | identifiant X |
| `followers` | Int | `0` | compteur |
| `following` | Int | `0` | compteur |
| `publicRepos` | Int | `0` | compteur |
| `autoSync` | Boolean | `false` | publication automatique après sauvegarde |
| `createdAt` | DateTime | `now()` | inscription |
| `updatedAt` | DateTime | `@updatedAt` | dernière mise à jour |
| `lastSyncedAt` | DateTime? | — | dernière synchronisation GitHub |

Relations : `connection` (1-1), `skins`, `sessions`, `deployments`, `likes`, `versions`, `themes`, `themeVersions`, `themeLikes`, `themeRatings`, `audits`, `snapshots`, `repoAudits`.

Écritures : upsert dans le callback OAuth, mise à jour dans `syncGithubProfile`, `applyDeployment` (`lastSyncedAt`), `updateSettings` (`autoSync`).

## `GitHubConnection`

| Champ | Type | Contraintes | Rôle |
| --- | --- | --- | --- |
| `id` | String | `@id`, `cuid()` | identifiant |
| `userId` | String | `@unique` | propriétaire |
| `encryptedAccessToken` | String | — | jeton AES-256-GCM |
| `scopes` | String | — | scopes accordés, séparés par espaces/virgules |
| `githubLogin` | String | — | login au moment de la connexion |
| `connectedAt` | DateTime | `now()` | date de connexion |
| `updatedAt` | DateTime | `@updatedAt` | mise à jour |

Relation : `user` avec `onDelete: Cascade`.
Écritures : `saveGithubConnection`, `disconnectGithub` (suppression).

## `Session`

| Champ | Type | Contraintes | Rôle |
| --- | --- | --- | --- |
| `id` | String | `@id` | identifiant |
| `token` | String | `@unique` | jeton opaque 32 octets base64url |
| `userId` | String | — | propriétaire |
| `expiresAt` | DateTime | — | expiration à 30 jours |
| `createdAt` | DateTime | `now()` | création |

Index : `@@index([userId])`. Relation `user` en cascade.
Lecture : `getCurrentUser()` ; suppression : `destroySession`, expiration automatique.

## `Skin`

| Champ | Type | Contraintes / défaut | Rôle |
| --- | --- | --- | --- |
| `id` | String | `@id` | identifiant |
| `userId` | String | — | propriétaire |
| `name` | String | — | nom de la skin |
| `description` | String? | — | description |
| `templateId` | String? | — | modèle d’origine |
| `colors` | Json | — | copie de `config.theme` |
| `configuration` | Json | — | `SkinConfig` complet |
| `readme` | String | `""` | dernier README publié |
| `isActive` | Boolean | `false` | skin sélectionnée |
| `isPublic` | Boolean | `false` | visible dans le marketplace |
| `slug` | String | `@unique`, `cuid()` | URL publique `/s/<slug>` |
| `installs` | Int | `0` | installations |
| `createdAt` | DateTime | `now()` | création |
| `updatedAt` | DateTime | `@updatedAt` | mise à jour |

Index : `@@index([userId])`, `@@index([isPublic])`.
Relations : `user`, `versions`, `deployments`, `likes`.

Écritures : `createSkin`, `updateSkin`, `setActiveSkin`, `duplicateSkin`, `deleteSkin`, `setSkinVisibility`, `installSkin`, `applyTheme`, `applyDeployment`, `restoreVersion`.

## `SkinVersion`

| Champ | Type | Contraintes | Rôle |
| --- | --- | --- | --- |
| `id` | String | `@id` | identifiant |
| `skinId` | String | — | skin concernée |
| `userId` | String | — | auteur |
| `content` | String | — | README sauvegardé |
| `config` | Json? | — | configuration au moment du snapshot |
| `version` | Int | — | numéro croissant par skin |
| `message` | String? | — | libellé |
| `createdAt` | DateTime | `now()` | date |

Contraintes : `@@unique([skinId, version])`, `@@index([skinId])`.
Relations : `skin`, `user`, suppression en cascade.
Création : `applyDeployment` (avant chaque publication). Lecture/restauration/suppression : `getSkinVersions`, `restoreVersion`, `deleteVersion`.

## `Deployment`

| Champ | Type | Contraintes / défaut | Rôle |
| --- | --- | --- | --- |
| `id` | String | `@id` | identifiant |
| `skinId` | String? | — | skin publiée |
| `userId` | String | — | auteur |
| `repository` | String | — | `owner/repo` |
| `commitSha` | String? | — | SHA du commit |
| `status` | String | `"pending"` | `success` ou `failed` en pratique |
| `error` | String? | — | message tronqué |
| `createdAt` | DateTime | `now()` | création |
| `deployedAt` | DateTime? | — | date de succès |

Index `@@index([userId])`. `skinId` passe à `null` si la skin est supprimée (`onDelete: SetNull`).
Écritures : `applyDeployment` (succès et échec).

## `Theme`

| Champ | Type | Contraintes / défaut | Rôle |
| --- | --- | --- | --- |
| `id` | String | `@id` | identifiant |
| `userId` | String | — | auteur |
| `name` | String | — | nom |
| `description` | String? | — | description |
| `category` | String | `"custom"` | catégorie |
| `tags` | String[] | `[]` | tags |
| `slug` | String | `@unique`, `cuid()` | URL publique |
| `document` | Json | — | `ThemeDocument` |
| `colors` | Json | — | copie de `document.colors` |
| `version` | String | `"1.0.0"` | version sémantique |
| `isPublic` | Boolean | `false` | galerie communautaire |
| `isDefault` | Boolean | `false` | thème par défaut de l’utilisateur |
| `isFavorite` | Boolean | `false` | favori |
| `installs` | Int | `0` | installations/duplications |
| `downloads` | Int | `0` | exports |
| `source` | String? | — | origine (import, builtin, etc.) |
| `createdAt` | DateTime | `now()` | création |
| `updatedAt` | DateTime | `@updatedAt` | mise à jour |

Index : `@@index([userId])`, `@@index([isPublic])`.
Relations : `user`, `versions`, `likes`, `ratings`.

## `ThemeVersion`

| Champ | Type | Rôle |
| --- | --- | --- |
| `id` | String | identifiant |
| `themeId` | String | thème |
| `userId` | String | auteur |
| `snapshot` | Json | document complet |
| `version` | String | version sémantique |
| `message` | String? | libellé |
| `createdAt` | DateTime | date |

Index `@@index([themeId])`, relations en cascade.
Écritures : `saveTheme` avec `createVersion`, `restoreThemeVersion`.

## `ThemeLike` et `ThemeRating`

| Modèle | Champs | Contraintes |
| --- | --- | --- |
| `ThemeLike` | `id`, `themeId`, `userId`, `createdAt` | `@@unique([themeId, userId])`, index `themeId` |
| `ThemeRating` | `id`, `themeId`, `userId`, `value` (défaut 5), `createdAt`, `updatedAt` | `@@unique([themeId, userId])`, index `themeId` |

Un utilisateur ne peut liker/noter qu’une fois ; `toggleThemeLike` supprime ou crée, `rateTheme` fait un upsert. La valeur de note n’est pas bornée par la base ; la Server Action la valide.

## `SkinLike`

| Champ | Type | Contraintes |
| --- | --- | --- |
| `id` | String | `@id` |
| `skinId` | String | — |
| `userId` | String | — |
| `createdAt` | DateTime | `now()` |

`@@unique([skinId, userId])`, index `skinId`, relations en cascade. Utilisé par `toggleSkinLike`.

## `ProfileAudit`

| Champ | Type | Rôle |
| --- | --- | --- |
| `id` | String | identifiant |
| `userId` | String | auteur |
| `score` | Int | score global |
| `report` | Json | rapport complet |
| `input` | Json | données GitHub collectées |
| `createdAt` | DateTime | date |

Index `@@index([userId, createdAt])`. Permet de régénérer un README sans re-collecter GitHub. Écriture : `runProfileAudit`.

## `RepoAudit`

| Champ | Type | Rôle |
| --- | --- | --- |
| `id` | String | identifiant |
| `userId` | String | auteur |
| `owner` | String | propriétaire GitHub |
| `name` | String | dépôt |
| `commitSha` | String | commit scanné |
| `mode` | String | `quick` ou `full` |
| `overall` | Int? | score global, `null` si aucun score |
| `coverage` | Int | pourcentage de checks exécutés |
| `findings` | Int | nombre de constats |
| `report` | Json | rapport complet |
| `createdAt` | DateTime | date |

Index `@@index([userId, owner, name, createdAt])`. Écriture : `scanRepositoryHealth`. Lecture : `listRepoAudits`, `exportHealthReport`.

## `ProfileSnapshot`

| Champ | Type | Rôle |
| --- | --- | --- |
| `id` | String | identifiant |
| `userId` | String | auteur |
| `kind` | String | type de changement (`bio`, `readme`, etc.) |
| `payload` | Json | valeurs originales |
| `createdAt` | DateTime | date |
| `restoredAt` | DateTime? | date de restauration |

Index `@@index([userId, createdAt])`. Création avant toute écriture GitHub dans `applyAuditChanges` ; lecture et restauration via `listProfileSnapshots`, `restoreProfileSnapshot`.

## Règles de suppression

| Relation | Comportement |
| --- | --- |
| `User` → toutes ses relations | `Cascade` |
| `Skin` → `SkinVersion`, `SkinLike` | `Cascade` |
| `Skin` → `Deployment` | `SetNull` sur `Deployment.skinId` |
| `Theme` → `ThemeVersion`, `ThemeLike`, `ThemeRating` | `Cascade` |
| `GitHubConnection`, `Session` | `Cascade` depuis `User` |

La suppression d’un utilisateur n’est pas exposée par l’interface ; la suppression d’une skin ou d’un thème l’est.

## Requêtes et fonctions d’accès

### `src/lib/queries.ts`

| Fonction | Lecture / écriture | Usage |
| --- | --- | --- |
| `listSkins(userId)` | lecture | bibliothèque, builder |
| `getSkin(userId, skinId)` | lecture | éditeur |
| `getActiveSkin(userId)` | lecture | dashboard, widgets, thèmes |
| `getSkinVersions(userId, skinId)` | lecture | historique |
| `getDeployments(userId, limit = 20)` | lecture | journal |
| `getDashboardData(userId)` | lecture agrégée | vue d’ensemble |
| `listPublicSkins(userId, query)` | lecture | marketplace |
| `getPublicSkinBySlug(slug, userId?)` | lecture | page publique |

### `src/lib/themes/queries.ts`

| Fonction | Rôle |
| --- | --- |
| `toThemeRecord(row)` | normalise une ligne Prisma en objet applicatif |
| `listUserThemes(userId)` | thèmes personnels |
| `getThemeForUser(userId, themeId)` | builder privé |
| `getThemeVersions(userId, themeId)` | historique |
| `listPublicThemes(viewerId, query)` | galerie communautaire |
| `getPublicTheme(slug, viewerId?)` | page publique |
| `getThemeById(themeId)` | lecture générique |

### Écritures par Server Action

| Fichier | Modèles touchés |
| --- | --- |
| `account.ts` | `User`, `GitHubConnection`, `Session` |
| `skins.ts` | `Skin`, `SkinLike` |
| `deploy.ts` | `Skin`, `SkinVersion`, `Deployment`, `User` |
| `themes.ts` | `Theme`, `ThemeVersion`, `ThemeLike`, `ThemeRating`, `Skin` |
| `audit.ts` | `ProfileAudit`, `ProfileSnapshot`, `User` |
| `health.ts` | `RepoAudit` |

## Données JSON

| Colonne | Schéma applicatif | Validation |
| --- | --- | --- |
| `Skin.configuration` | `SkinConfig` | `skinConfigSchema` / `parseSkinConfig` |
| `Skin.colors` | `SkinTheme` | sous-schéma de `SkinConfig` |
| `Theme.document` | `ThemeDocument` | `themeDocumentSchema` / `parseThemeDocument` |
| `Theme.colors` | `ThemeColors` | sous-schéma |
| `ThemeVersion.snapshot` | `ThemeDocument` | validation à la restauration |
| `ProfileAudit.report` | `AuditReport` | produit par `analyzeProfile` |
| `ProfileAudit.input` | `AuditInput` | produit par `collectAuditInput` |
| `RepoAudit.report` | `HealthReport` | produit par `scanRepository` |
| `ProfileSnapshot.payload` | objet libre selon `kind` | défini par `applyAuditChanges` |

## Index et unicité

| Contrainte | Modèle | Effet |
| --- | --- | --- |
| `githubId @unique` | User | un compte par identité GitHub |
| `username @unique` | User | login unique |
| `userId @unique` | GitHubConnection | une connexion par utilisateur |
| `token @unique` | Session | lookup direct |
| `slug @unique` | Skin, Theme | URLs publiques uniques |
| `[skinId, version] @unique` | SkinVersion | numérotation sans doublon |
| `[themeId, userId] @unique` | ThemeLike, ThemeRating | un like / une note par utilisateur |
| `[skinId, userId] @unique` | SkinLike | un like par utilisateur |
| index `[userId]` | Session, Skin, Deployment, Theme | requêtes par propriétaire |
| index `[isPublic]` | Skin, Theme | galeries |
| index composites audit | ProfileAudit, RepoAudit, ProfileSnapshot | historique par utilisateur |

## Règles d’accès aux données

- Aucune policy RLS PostgreSQL : l’autorisation est applicative.
- Chaque Server Action privée appelle `requireUser()`.
- Les lectures par identifiant vérifient `userId` (sauf ressources publiques explicitement filtrées par `isPublic`).
- Le client Prisma n’est jamais importé dans un composant client.
- Les secrets (`DATABASE_URL`, `TOKEN_ENCRYPTION_KEY`) ne sont jamais renvoyés par une requête.

## Ce que la base ne stocke pas

- Les fichiers README bruts de tous les dépôts scannés (seul le rapport est conservé).
- Les jetons en clair.
- Les sessions OAuth temporaires (`state`, `verifier`) qui restent dans des cookies.
- Les brouillons de thème non enregistrés (uniquement `localStorage`).
- Les images ou assets : seules des URLs sont stockées.
