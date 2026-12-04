# 06 — Fonctionnalités et logique métier

Ce document décrit les fonctionnalités réellement implémentées, leur déclenchement, leurs étapes et les fonctions concernées.

## 1. Authentification GitHub

### Objectif
Créer un compte local, stocker un jeton GitHub chiffré et ouvrir une session opaque.

### Déclenchement
- Bouton « Start for free » / « Continue with GitHub » ;
- accès à une page `/dashboard/*` sans session (middleware) ;
- installation d’une skin ou d’un thème public.

### Parcours

```mermaid
sequenceDiagram
  participant U as Utilisateur
  participant A as /api/auth/github
  participant GH as GitHub
  participant CB as /api/auth/github/callback
  participant DB as PostgreSQL

  U->>A: GET ?next=/dashboard
  A->>A: state + verifier + challenge S256
  A-->>U: cookies gss_oauth_* + redirect GitHub
  U->>GH: autorise les scopes
  GH-->>CB: code + state
  CB->>CB: compare state (safeEqual)
  CB->>GH: POST access_token + code_verifier
  CB->>GH: GET /user, /user/emails
  CB->>DB: upsert User
  CB->>DB: upsert GitHubConnection (jeton AES-256-GCM)
  CB->>DB: create Session (30 jours)
  CB-->>U: cookie gss_session + redirect next
```

### Règles
- Cookies OAuth : `httpOnly`, `SameSite=Lax`, `Secure` en production, 10 minutes.
- `state` comparé en temps constant (`safeEqual`).
- Destination validée par `safeNextPath()`.
- En cas d’erreur, redirection vers `/login?error=...` avec un message traduit.
- Les scopes par défaut sont `read:user user:email public_repo` ; `user` est requis pour modifier la bio, `public_repo` pour publier.
- Le jeton GitHub n’est jamais envoyé au navigateur.

### États
- GitHub non configuré → `/login?error=oauth_not_configured` ;
- accès refusé → `access_denied` ;
- state invalide → `invalid_state` ;
- code manquant → `missing_code` ;
- échange échoué → `oauth_failed` ;
- rate limit OAuth (30/min/IP) → `rate_limited`.

### Fichiers
`src/app/api/auth/github/route.ts`, `src/app/api/auth/github/callback/route.ts`, `src/lib/github.ts`, `src/lib/session.ts`, `src/lib/crypto.ts`, `src/lib/redirects.ts`.

## 2. Déconnexion

- Server Action `logout()` : supprime la session en base, efface le cookie, redirige.
- `disconnectGithub()` : supprime la connexion GitHub et le jeton associé ; les skins restent.
- Déclencheurs : sidebar, menu topbar, `DisconnectButton` dans Intégration et Paramètres.

## 3. Synchronisation du profil

- `syncGithubProfile()` : relit `GET /user` avec le jeton, met à jour nom, bio, avatar, localisation, blog, entreprise, compteurs et `lastSyncedAt`.
- `syncProfileForm()` : wrapper de formulaire utilisé par le topbar et la page Intégration.
- Déclencheur : bouton « Sync profile ».
- Réponse : `ActionResult<{ username }>` ou message d’erreur.

## 4. Création d’une skin

### Déclenchement
`NewSkinButton` depuis le dashboard, Mes skins ou Modèles.

### Étapes
1. Dialogue : nom obligatoire (1–80 caractères), modèle optionnel.
2. `createSkin({ name, description?, templateId? })`.
3. `requireUser()`.
4. Validation Zod.
5. Chargement du modèle (`getTemplate`) ou `defaultSkinConfig`.
6. Génération d’un slug `nom-<8 caractères aléatoires>`.
7. `Skin.create` avec `configuration`, `colors`, `isActive` si première skin.
8. `revalidatePath("/dashboard")`, `/dashboard/skins`.
9. Redirection vers `/dashboard/editor/<id>`.

### Modèles
10 modèles : `minimal-developer`, `cyberpunk`, `midnight-purple`, `ocean-blue`, `neon-green`, `terminal-hacker`, `apple-inspired`, `creative-designer`, `open-source-contributor`, `professional-developer`.

## 5. Édition d’une skin

### Modèle de données
`SkinConfig` (Zod) :

| Bloc | Champs |
| --- | --- |
| `identity` | `displayName`, `headline`, `bio`, `location`, `website`, `email`, `socials[]` |
| `theme` | `mode`, `accent`, `title`, `text`, `badge`, `background`, `border`, `divider` |
| `header` | `variant`, `bannerUrl`, `typingLines[]`, `showAvatar`, `avatarSize`, `subtitle` |
| `about` | `enabled`, `title`, `body` |
| `widgets` | `stats`, `languages`, `streak`, `trophies`, `activity`, `visitors`, `socialBadges` |
| `techStack` | 0–40 identifiants du catalogue |
| `sections[]` | 0–12 sections `{ id, title, body, enabled }` |
| `footer` | `enabled`, `text` |
| `customMarkdown` | 0–20 000 caractères |

### Étapes
1. La page charge la skin propriétaire (`getSkin`).
2. `SkinEditor` initialise l’état depuis `config`.
3. Chaque modification recalcule le README en mémoire (`useMemo`).
4. `dirty` est vrai si le snapshot JSON diffère du snapshot sauvegardé.
5. `save()` valide avec `validateSkinConfig`, vérifie le nom, appelle `updateSkin`.
6. En cas de succès : toast, `router.refresh()`, et si `autoSync` est actif, ouverture du dialogue de publication.

### Règles métier
- Une couleur doit être hexadécimale (`#RGB` ou `#RRGGBB`).
- Maximum 10 réseaux sociaux, 5 lignes de typing, 12 sections, 40 technologies.
- `parseSkinConfig` fusionne les valeurs stockées avec les défauts ; une configuration invalide retombe sur `defaultSkinConfig`.
- Le nom de la skin est obligatoire, la description limitée à 300 caractères.

## 6. Aperçu GitHub et rendu README

### Fonction
`renderReadme(config, profile)` construit le Markdown dans cet ordre :

1. bannière (`banner`, `gradient`, `typing`, `minimal`) ;
2. avatar optionnel ;
3. titre `# Hi, I'm ...`, sous-titre, lignes de typing ;
4. localisation, site, email ;
5. badges sociaux ;
6. section « About me » ;
7. badges de technologies ;
8. widgets (stats + langages, streak, trophies, activity) ;
9. sections activées ;
10. Markdown personnalisé ;
11. compteur de vues ;
12. pied de page.

### Diviseurs
- `line` → `---` ;
- `dots` → `<div align="center">• • •</div>` ;
- `gradient` → image `capsule-render` de 2 px ;
- `none` → aucun.

### Widgets et sources
| Widget | Source | Paramètres |
| --- | --- | --- |
| Stats | `github-readme-stats` | `show_icons`, `include_all_commits`, `count_private`, couleurs du thème |
| Langages | `github-readme-stats/top-langs` | `layout`, `langs_count` 3–20 |
| Streak | `streak-stats.demolab.com` | couleurs, mode dark/default |
| Trophées | `github-profile-trophy` | colonnes 3–8, thème `onedark`/`flat` |
| Activité | `github-readme-activity-graph` | 7–90 jours, couleurs |
| Visiteurs | `komarev.com/ghpvc` | label personnalisé |
| Badges sociaux | `shields.io` | 10 plateformes |

### Rendu dans l’application
`Markdown` sanitize le HTML puis `GithubPreview` recompose l’en-tête de profil GitHub. `demoteReadmeH1` abaisse le premier titre pour l’aperçu.

## 7. Constructeur README

- Sélection d’une skin existante.
- Insertion d’extraits Markdown à la position du curseur.
- Aperçu live et vue brute.
- Génération IA optionnelle.
- Sauvegarde dans `config.customMarkdown` via `updateSkin`.
- Confirmation si l’on change de skin avec des modifications non enregistrées.

## 8. Générateur IA

### Déclenchement
`AiGeneratorDialog` depuis l’éditeur ou le constructeur README.

### Requête
`POST /api/ai/readme`

```json
{
  "role": "Full-stack engineer",
  "skills": "TypeScript, React, PostgreSQL",
  "highlights": "Open-source maintainer",
  "tone": "professional"
}
```

### Étapes serveur
1. Rejet si `Content-Length > 16 384`.
2. `getCurrentUser()` → 401 si absent.
3. `rateLimit("ai:<userId>", 5, 60 000)` → 429 avec `Retry-After`.
4. Parsing JSON → 400 si invalide.
5. Validation Zod : `role` 2–120, `skills` 2–500, `highlights` ≤ 1000, `tone` parmi 4.
6. `generateReadmeMarkdown()` appelle `${ZAI_API_BASE}/chat/completions` avec `ZAI_MODEL`, température 0.6, timeout 30 s.
7. Nettoyage des fences Markdown, troncature à 8 000 caractères.
8. Réponse `{ markdown }`.

### États
- `503` `AI_NOT_CONFIGURED` si `ZAI_API_KEY` absent ;
- `502` si le fournisseur échoue ou renvoie vide ;
- le brouillon n’est jamais publié automatiquement.

## 9. Publication du README sur GitHub

### Préparation
`prepareDeployment(skinId)` :
1. vérifie la propriété de la skin ;
2. lit le jeton ;
3. vérifie le scope `public_repo` ou `repo` ;
4. inspecte `username/username` (dépôt, README, SHA, branche) ;
5. rend le prochain README ;
6. calcule les statistiques de diff (`src/lib/diff.ts`) ;
7. retourne le tout au dialogue.

### Application
`applyDeployment({ skinId, expectedSha, createRepo, confirmed: true })` :
1. session + rate limit 10/min ;
2. validation Zod et confirmation obligatoire ;
3. nouvelle lecture du dépôt ;
4. création du dépôt de profil si absent et si `createRepo` ;
5. refus si le README est déjà identique ;
6. refus si le SHA a changé entre l’aperçu et l’application (sauf dépôt nouvellement créé) ;
7. `PUT /contents/README.md` avec le SHA ;
8. création d’une `SkinVersion` contenant l’ancien README et la configuration ;
9. création d’un `Deployment` `success` avec SHA du commit ;
10. mise à jour de `lastSyncedAt`, activation de la skin, stockage du README publié ;
11. revalidation des pages.

### Échec
- Un `Deployment` `failed` est créé avec un message tronqué à 500 caractères.
- Aucune version n’est créée si l’écriture échoue.
- Message générique si l’erreur n’est pas une `GithubApiError`.

## 10. Historique et restauration

- Chaque publication enregistre l’ancien README dans `SkinVersion`.
- `restoreVersion(versionId)` recharge la configuration du snapshot et met à jour `Skin.configuration`, `Skin.colors`, `Skin.readme`.
- `deleteVersion(versionId)` supprime uniquement le snapshot de l’utilisateur.
- La restauration ne republie pas automatiquement sur GitHub : elle rétablit l’état local de la skin.

## 11. Marketplace de skins

### Publication
`setSkinVisibility(skinId, isPublic)` rend une skin visible et génère une page `/s/<slug>`.

### Recherche et tri
`listPublicSkins(userId, { q, sort })` :
- exclut les skins de l’utilisateur courant ;
- filtre `isPublic` ;
- recherche sur nom, description et auteur ;
- trie par `recent`, `popular` (likes) ou `installs`.

### Like
`toggleSkinLike(skinId)` crée ou supprime un `SkinLike` unique par utilisateur.

### Installation
`installSkin(skinId)` :
1. vérifie que la skin est publique et non possédée ;
2. copie nom, description, configuration et couleurs ;
3. incrémente `installs` ;
4. crée une skin privée dans la bibliothèque de l’utilisateur.

## 12. Theme Studio

### Création
- `createTheme` valide le document, génère un slug et enregistre `document`, `colors`, `version`.
- Le builder peut partir d’un thème intégré ou de `defaultThemeDocument`.

### Édition
- `ThemeBuilder` maintient un document `ThemeDocument`, un historique undo/redo et un JSON synchronisé.
- Autosave : brouillon local puis `saveTheme` sans création de version.
- Sauvegarde explicite : `saveTheme` avec `createVersion: true` crée un `ThemeVersion`.
- `restoreThemeVersion` recharge un snapshot.
- `duplicateTheme`, `deleteTheme`, `setDefaultTheme`, `toggleThemeFavorite`, `setThemeVisibility`.

### Application à une skin
`applyTheme({ source, skinId? })` :
- si `skinId` est fourni : vérifie la propriété, applique la présentation et conserve le contenu ;
- sinon : crée une nouvelle skin à partir du thème (`themeToSkinConfig`).
- La présentation remplace `theme` et la variante/bannière d’en-tête ; les textes, sections, widgets, stack, réseaux et footer restent inchangés.

### Publication communautaire
`publishThemeToGithub` crée un dépôt (ou réutilise un dépôt existant) et y écrit uniquement `README.md` et `theme.json` ; `setThemeVisibility` expose la page `/theme/<slug>`. Les likes, notes et téléchargements sont stockés dans `ThemeLike`, `ThemeRating`, `Theme.downloads`. Le site statique `site/` n’est produit que par l’export ZIP, pas par cette publication GitHub.

### Import
`ThemeImporter` accepte :
- JSON collé ou fichier ;
- ZIP contenant `theme.json` (5 MB max) ;
- URL HTTPS ;
- dépôt GitHub.

`previewRemoteTheme` récupère et valide sans enregistrer ; `importTheme` enregistre. Les migrations `0.x` → `1.1.0` sont appliquées par `migrateThemeInput`.

### Export
`GET /api/themes/[id]/export?format=json|zip`
- `builtin:<slug>` pour un thème intégré ;
- thème personnel privé accessible uniquement au propriétaire ;
- thème public accessible à tous ;
- JSON ou ZIP (`index.html`, `styles.css`, `theme.json`, `.nojekyll`, `site/`) ;
- incrémente `downloads` pour un thème en base ;
- rate limit 60/min/IP.

### Mixer
`mixTheme(selection)` combine :
- palette de base ;
- palette secondaire ;
- style de composants ;
- fond ;
- pack de mouvement.

Les conflits sont signalés puis le résultat est enregistré comme thème normal via `createTheme`.

## 13. Audit de profil GitHub

### Collecte
`collectAuditInput(token)` :
- `GET /user` ;
- `GET /users/:login/repos?per_page=100` ;
- README et releases des 8 dépôts les plus prometteurs ;
- README du dépôt de profil.

### Analyse
`analyzeProfile(input)` produit :
- 10 catégories pondérées ;
- score global et note (`excellent`, `good`, `average`, `weak`) ;
- constats `critical`, `improvement`, `good` ;
- compétences détectées ;
- classement de projets ;
- corrections de bio `safe` / `suggested` ;
- analyse du README existant.

### Application
`applyAuditChanges` :
1. valide la sélection ;
2. relit l’audit ;
3. crée un `ProfileSnapshot` par type de changement ;
4. met à jour la bio via `PATCH /user` si le scope `user` est présent ;
5. publie le README via le dépôt de profil ;
6. revalide le dashboard.

`restoreProfileSnapshot` réécrit les valeurs sauvegardées et marque `restoredAt`.

### Limites explicites
Les statuts GitHub, les dépôts pinned, le calendrier de contributions et les signaux privés ne sont pas disponibles via l’API REST utilisée ; ils sont signalés comme tels.

## 14. Santé de dépôt

### Collecte
`fetchRepoSnapshot({ token, owner, repo, mode })` :
- métadonnées du dépôt ;
- SHA du dernier commit ;
- arbre récursif ;
- contenus bornés (quick ≈ 90 fichiers / 600 KB, full ≈ 320 fichiers / 2 MB) ;
- ignore `node_modules`, `.next`, `dist`, `build`, `vendor` ;
- ne télécharge pas les binaires.

### Analyse
`scanRepository(input)` exécute des règles statiques dans 7 catégories : sécurité, dépendances, qualité, performance, accessibilité, SEO, hygiène du dépôt. Les secrets détectés sont masqués. `queryOsv()` interroge OSV.dev pour les 80 premiers paquets npm.

### Score
Chaque catégorie démarre à 100 et perd 30/18/8/3/0 points selon la sévérité. Le score global est la moyenne pondérée des catégories exécutées. Une catégorie sans check exécuté vaut `null`. La couverture est affichée.

### Correctifs
`buildFixProposals` propose uniquement des fichiers additifs :
`.gitignore`, `SECURITY.md`, `CONTRIBUTING.md`, `.github/workflows/ci.yml`, `.github/dependabot.yml`.

`applyFixProposals` :
1. relit le dépôt ;
2. crée la branche `skin-studio/health-<id>` ;
3. commit les fichiers sur cette branche ;
4. ouvre une pull request vers la branche par défaut ;
5. ne modifie jamais un fichier existant.

### Historique
Chaque scan crée un `RepoAudit` (commit, mode, score, couverture, nombre de constats, rapport JSON). L’export produit JSON ou Markdown, jamais PDF.

## 15. Paramètres du compte

- `updateSettings({ autoSync })` : active/désactive la synchronisation automatique après sauvegarde.
- Les données de profil proviennent de GitHub et ne sont pas éditables dans GitSkin.
- La déconnexion supprime la connexion et le jeton, pas le compte.
- La suppression de compte n’est pas implémentée.

## 16. Internationalisation

- Changement de langue immédiat via `I18nProvider`.
- Écriture cookie + `localStorage`, mise à jour `<html lang/dir>`, `router.refresh()`.
- Les pages publiques de marketing restent en anglais avec `<html lang="en">` ; les écrans authentifiés suivent la langue choisie.
- Les contenus utilisateur (noms de skins, README, descriptions) ne sont jamais traduits.

## 17. Recherche, filtres et pagination

| Écran | Recherche | Filtres | Tri | Pagination |
| --- | --- | --- | --- | --- |
| Marketplace | `q` sur nom/description/auteur | — | recent, popular, installs | aucune (liste complète) |
| Theme Studio | `q` | catégorie, favoris, onglet | recent côté communauté | aucune |
| Déploiements | — | — | date desc | limite 40 |
| Versions | — | — | date desc | limite 40 |
| Audit snapshots | — | — | date desc | limite 20 |
| Project Health history | — | — | date desc | 10 |
| Dépôts auditables | — | — | API GitHub | limite interne |

Il n’existe pas de pagination par pages numérotées ni de chargement infini.

## 18. Notifications et retours utilisateur

- `sonner` pour les succès/erreurs des actions client.
- Messages d’erreur inline dans les formulaires et les cartes.
- `role="alert"` sur les erreurs critiques de connexion.
- Pas de notifications push, e-mail ou webhook.
