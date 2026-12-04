# 10 — Navigation et parcours utilisateur

## Structure de navigation

### Navigation publique

Header `SiteHeader` :

| Libellé | Cible | Type |
| --- | --- | --- |
| Features | `/#features` | ancre |
| Templates | `/#templates` | ancre |
| How it works | `/#how-it-works` | ancre |
| Security | `/#security` | ancre |
| Docs | `/docs` | page |
| Documentation | `/docs` | bouton secondaire |
| Continue with GitHub | `/api/auth/github` | OAuth |
| Dashboard | `/dashboard` | si connecté |
| Open dashboard | `/dashboard` | menu mobile si connecté |

Le header est sticky. En mobile, un bouton ouvre un panneau vertical avec les mêmes liens et un bouton d’action plein largeur.

### Navigation dashboard

Sidebar, groupe **Workspace** :

| Libellé traduit | Route | Tag |
| --- | --- | --- |
| `nav.overview` | `/dashboard` | — |
| `nav.profileAudit` | `/dashboard/audit` | New |
| `nav.mySkins` | `/dashboard/skins` | — |
| `nav.skinEditor` | `/dashboard/editor` | — |
| `nav.themeStudio` | `/dashboard/themes` | New |
| `nav.readmeBuilder` | `/dashboard/readme-builder` | — |
| `nav.widgets` | `/dashboard/widgets` | — |
| `nav.templates` | `/dashboard/templates` | — |
| `nav.marketplace` | `/dashboard/marketplace` | New |
| `nav.integration` | `/dashboard/integration` | — |
| `nav.deployments` | `/dashboard/deployments` | — |
| `nav.settings` | `/dashboard/settings` | — |

Groupe **Developer Tools** :

| Libellé | Route | Tag |
| --- | --- | --- |
| `nav.projectHealth` | `/dashboard/project-health` | New |

Pied de sidebar : sélecteur de langue, lien Documentation, mention `v0.1 · MIT licensed`, formulaire de déconnexion.

### Navigation secondaire

- **Topbar** : fil « Workspace / username », badge de connexion, sélecteur de langue, synchronisation du profil, menu utilisateur (Intégration, Paramètres, Déconnexion).
- **Footer global** : colonnes Produit, Ressources, Communauté, Légal, bloc de soutien conditionnel, retour en haut.
- **Onglets internes** : Theme Studio (Library / Community), éditeur de skin (Identity, Theme, Header, Widgets, Content), builder de thème (plusieurs onglets de configuration).
- **Fils d’Ariane** : il n’existe pas de composant breadcrumb générique ; seul le fil texte du topbar joue ce rôle.

## Liens entre pages

```mermaid
flowchart TD
  L[Landing /] --> D[Docs /docs]
  L --> O[OAuth /api/auth/github]
  L --> T[Thèmes publics /theme/slug]
  O --> CB[Callback]
  CB --> DB[Dashboard /dashboard]
  DB --> S[Skins]
  DB --> E[Éditeur]
  DB --> TH[Theme Studio]
  DB --> A[Audit]
  DB --> H[Project Health]
  DB --> DEP[Déploiements]
  DB --> SET[Paramètres]
  S --> E
  E --> DEP
  TH --> TB[Builder /dashboard/themes/id]
  TH --> IMP[Import]
  TH --> MIX[Mixer]
  TH --> TP[Thème public /theme/slug]
  S --> SP[Skin publique /s/slug]
  SP --> E
  SP --> MP[Marketplace]
```

## Routes protégées et redirections

### Protection

- `src/middleware.ts` matche `/dashboard/:path*`.
- Sans cookie `gss_session` au format attendu, redirection vers `/login?next=<pathname>`.
- Le layout dashboard refait `getCurrentUser()` et redirige vers `/login` si la session est absente ou expirée.
- Les Server Actions appellent `requireUser()` et échouent avec `UNAUTHENTICATED` si la session a expiré.

### Redirections

| Situation | Redirection |
| --- | --- |
| `/dashboard/editor` | vers `/dashboard/editor/<activeSkinId>` ou `/dashboard/skins` |
| `/login` avec session valide | vers `/dashboard` |
| OAuth réussi | vers `next` validé, sinon `/dashboard` |
| OAuth échoué | vers `/login?error=...` |
| `/dashboard/*` sans session | vers `/login?next=...` |
| 404 dynamique skin/thème | `notFound()` |

### Validation des destinations

`safeNextPath()` n’accepte qu’un chemin interne commençant par `/`, refuse `//`, les schémas et les retours à la ligne. Toute destination externe est remplacée par `/dashboard`.

## Parcours d’inscription et de connexion

Il n’existe pas d’inscription par email ou mot de passe : **la première connexion GitHub crée le compte**.

```mermaid
flowchart TD
  A[Visiteur] --> B{Session ?}
  B -- non --> C[/login ou bouton GitHub/]
  C --> D[/api/auth/github]
  D --> E[GitHub autorisation]
  E --> F{State valide ?}
  F -- non --> G[/login?error=invalid_state]
  F -- oui --> H[Échange code + verifier]
  H --> I[Lecture profil GitHub]
  I --> J[Upsert User]
  J --> K[Connexion chiffrée]
  K --> L[Session 30 jours]
  L --> M[/dashboard ou next/]
  B -- oui --> M
```

### Cas d’erreur visibles

- GitHub OAuth non configuré ;
- accès refusé par l’utilisateur ;
- state absent ou invalide ;
- code manquant ;
- échange échoué ;
- rate limit.

La page login affiche aussi la liste des variables d’environnement manquantes, sans révéler leur valeur.

## Parcours de création et publication d’une skin

```mermaid
flowchart TD
  A[Dashboard] --> B[New skin]
  B --> C{Skin existante ?}
  C -- non --> D[isActive = true]
  C -- oui --> E[isActive = false]
  D --> F[Éditeur]
  E --> F
  F --> G[Modifier identité / thème / widgets]
  G --> H[Aperçu live]
  H --> I[Sauvegarder]
  I --> J{Auto-sync ?}
  J -- oui --> K[Dialogue Apply to GitHub]
  J -- non --> L[Rester dans l'éditeur]
  K --> M[Préparation diff]
  M --> N{Dépôt existe ?}
  N -- non --> O[Case créer le dépôt]
  N -- oui --> P[Confirmer]
  O --> P
  P --> Q[Commit GitHub]
  Q --> R[SkinVersion + Deployment]
  R --> S[Succès + liens]
```

## Parcours d’installation d’une skin publique

1. Visiteur ouvre `/s/<slug>`.
2. S’il n’est pas connecté, il clique « Sign in to install » → OAuth avec retour sur la page.
3. Connecté et non propriétaire : bouton d’installation.
4. `installSkin` copie la skin dans sa bibliothèque et incrémente `installs`.
5. L’utilisateur est redirigé vers l’éditeur de la copie (selon le composant).
6. La publication reste une action séparée et confirmée.

## Parcours Theme Studio

```mermaid
flowchart TD
  A[Theme Studio] --> B{Bibliothèque ou communauté ?}
  B -- bibliothèque --> C[Thème intégré ou personnel]
  B -- communauté --> D[Thème public /theme/slug]
  C --> E[Preview / Builder / Apply]
  D --> F[Dupliquer / Appliquer / Noter]
  E --> G[Éditer tokens, composition, animations]
  G --> H[Autosave brouillon]
  G --> I[Sauvegarde versionnée]
  I --> J[Export JSON/ZIP]
  I --> K[Publier sur GitHub]
  F --> L[Theme appliqué à la skin]
  K --> M[Dépôt README + theme.json]
```

### Import de thème

1. Onglet Import.
2. Choix : fichier JSON, ZIP, URL HTTPS, dépôt GitHub.
3. Validation côté client puis serveur.
4. Prévisualisation distante (`previewRemoteTheme`) sans écriture.
5. Import (`importTheme`) → redirection vers le builder.

## Parcours d’audit de profil

1. `/dashboard/audit` vérifie la connexion GitHub.
2. L’utilisateur saisit éventuellement un positionnement (≤ 160 caractères).
3. `runProfileAudit` collecte le profil, les dépôts, les README et releases.
4. Affichage du score global, des 10 catégories, constats et projets.
5. L’utilisateur choisit une correction de bio et/ou un style de README parmi 5.
6. Il sélectionne jusqu’à 6 projets.
7. `generateAuditReadme` produit un aperçu.
8. Confirmation explicite.
9. `applyAuditChanges` crée les snapshots puis écrit la bio et/ou le README.
10. En cas de besoin, `restoreProfileSnapshot` restaure les valeurs précédentes.

## Parcours Project Health

1. `/dashboard/project-health` vérifie la connexion.
2. `listAuditableRepositories` liste les dépôts de l’utilisateur (owner, collaborator, organization member).
3. Choix du dépôt et du mode `quick` ou `full`.
4. Scan : arbre, fichiers bornés, OSV.
5. Affichage score, couverture, catégories, constats filtrables.
6. Sélection de correctifs additifs.
7. `applyHealthFixes` crée une branche, commit et pull request.
8. L’utilisateur peut exporter JSON/Markdown ou consulter les 10 derniers scans.

## Parcours de déconnexion

1. Sidebar ou menu topbar → formulaire `logout`.
2. Suppression de la `Session` en base.
3. Suppression du cookie `gss_session`.
4. Redirection vers la page de connexion ou d’accueil.

La déconnexion GitHub (`disconnectGithub`) est distincte : elle supprime la connexion et le jeton, mais laisse la session active.

## Navigation responsive

- Mobile : pas de sidebar fixe ; barre supérieure avec logo et bouton menu ; tiroir de 280 px ; footer complet ; éditeurs avec bascule.
- Tablette : sidebar encore masquée ; grilles à deux colonnes.
- Desktop : sidebar et topbar visibles ; contenu principal décalé de 248 px côté `start`.
- RTL : le décalage utilise `ps`, le tiroir `start-0`, les bordures `border-e`.

## Routes non navigables directement

- `/dashboard/editor` redirige toujours.
- Les routes `/dashboard/themes/[id]` exigent une session et un identifiant valide (thème personnel ou `builtin:<slug>`).
- Les exports `/api/themes/...` sont des téléchargements, pas des pages.
- Les routes API ne sont pas indexées et ne figurent pas dans le sitemap.
