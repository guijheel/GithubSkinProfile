# 04 — Pages et routes

## Cartographie des routes

| URL | Fichier | Accès | Rendu | Rôle |
| --- | --- | --- | --- | --- |
| `/` | `src/app/page.tsx` | public | serveur, quasi statique | landing marketing, aperçu live, modèles, FAQ |
| `/docs` | `src/app/docs/page.tsx` | public | serveur | documentation produit et technique |
| `/login` | `src/app/login/page.tsx` | public, redirige si connecté | serveur | connexion GitHub, erreurs OAuth |
| `/s/[slug]` | `src/app/s/[slug]/page.tsx` | public | dynamique (`force-dynamic`) | skin communautaire publique |
| `/theme/[slug]` | `src/app/theme/[slug]/page.tsx` | public | dynamique | thème communautaire public + démo Pages |
| `/dashboard` | `src/app/dashboard/page.tsx` | privé | dynamique | vue d’ensemble |
| `/dashboard/audit` | `src/app/dashboard/audit/page.tsx` | privé | dynamique | audit de profil GitHub |
| `/dashboard/deployments` | `src/app/dashboard/deployments/page.tsx` | privé | dynamique | journal de publication et versions |
| `/dashboard/editor` | `src/app/dashboard/editor/page.tsx` | privé | serveur | redirection vers la skin active |
| `/dashboard/editor/[id]` | `src/app/dashboard/editor/[id]/page.tsx` | privé | dynamique | éditeur de skin |
| `/dashboard/integration` | `src/app/dashboard/integration/page.tsx` | privé | dynamique | état de la connexion GitHub |
| `/dashboard/marketplace` | `src/app/dashboard/marketplace/page.tsx` | privé | dynamique | skins publiques |
| `/dashboard/project-health` | `src/app/dashboard/project-health/page.tsx` | privé | dynamique | scan de dépôt |
| `/dashboard/readme-builder` | `src/app/dashboard/readme-builder/page.tsx` | privé | dynamique | éditeur Markdown |
| `/dashboard/settings` | `src/app/dashboard/settings/page.tsx` | privé | dynamique | compte, langue, publication |
| `/dashboard/skins` | `src/app/dashboard/skins/page.tsx` | privé | serveur | bibliothèque de skins |
| `/dashboard/templates` | `src/app/dashboard/templates/page.tsx` | privé | serveur | modèles |
| `/dashboard/themes` | `src/app/dashboard/themes/page.tsx` | privé | dynamique | bibliothèque et galerie de thèmes |
| `/dashboard/themes/[id]` | `src/app/dashboard/themes/[id]/page.tsx` | privé | dynamique | constructeur de thème |
| `/dashboard/themes/import` | `src/app/dashboard/themes/import/page.tsx` | privé | dynamique | import de thème |
| `/dashboard/themes/mixer` | `src/app/dashboard/themes/mixer/page.tsx` | privé | dynamique | mixeur de thèmes |
| `/dashboard/themes/new` | `src/app/dashboard/themes/new/page.tsx` | privé | dynamique | nouveau thème |
| `/dashboard/widgets` | `src/app/dashboard/widgets/page.tsx` | privé | dynamique | catalogue et activation des widgets |
| `/robots.txt` | `src/app/robots.ts` | public | généré | règles d’indexation |
| `/sitemap.xml` | `src/app/sitemap.ts` | public | généré, `revalidate = 3600` | plan du site |
| `/manifest.webmanifest` | `src/app/manifest.ts` | public | généré | manifeste PWA |
| `/theme.schema.json` | `public/theme.schema.json` | public | statique | JSON Schema du thème |

Toutes les pages `/dashboard/*` sont protégées deux fois : par `src/middleware.ts` (présence d’un cookie de session bien formé) et par `requireUser()` dans la page ou le layout. Le layout dashboard est `force-dynamic` et déclare `robots: { index: false, follow: false }`.

## Pages publiques

### `/` — Landing

- **Objectif** : présenter le produit, convertir vers OAuth GitHub et montrer un aperçu concret.
- **Structure** : header sticky, hero avec dégradé et grille, démo live, chiffres clés, « How it works » en trois étapes, grille de modèles, fonctionnalités, bloc sécurité, FAQ, appel à l’action, footer.
- **Données** : `SKIN_TEMPLATES.slice(0, 6)`, session éventuelle (`getCurrentUser`), URL canonique via `getSiteUrl()`.
- **Composants** : `SiteHeader`, `Reveal`, `LiveDemo`, `TemplateThumbnail`, `Button`, `Badge`, `Logo`, `JsonLd`, icônes Lucide.
- **Interactions** : ancre `#templates`, `#how-it-works`, `#security`, `#features` ; bouton « Start for free » vers `/api/auth/github` ; liens Docs.
- **SEO** : métadonnées globales héritées, canonical `/`, JSON-LD `SoftwareApplication` et `FAQPage`.
- **Responsive** : grilles 1 → 2 → 3/4 colonnes, header mobile avec menu déroulant.
- **État** : aucun état client hors ouverture du menu et animation `Reveal`.
- **Remarque factuelle** : les statistiques du hero utilisent `BUILTIN_THEME_COUNT` pour les thèmes ; les autres valeurs (`7`, `1`, `0`) restent statiques.

### `/docs` — Documentation publique

- **Objectif** : expliquer le démarrage, le format de thème, la publication, la sécurité, la vie privée et la licence.
- **Structure** : header, sommaire latéral (desktop), sections ancrées (`quick-start`, `themes`, `publishing`, `security`, `project-health`, `privacy`, `license`), exemples JSON et blocs de code.
- **Données** : contenu statique dans le fichier, session éventuelle, JSON-LD `TechArticle`.
- **Interactions** : navigation par ancres, liens vers `/login` et GitHub.
- **SEO** : canonical `/docs`, métadonnées dédiées.
- **Responsive** : sommaire replié sur mobile, contenu en une colonne.
- **Remarque factuelle** : cette page lit `BUILTIN_THEME_COUNT` ; `BUILTIN_THEMES` en contient 101, dont 50 thèmes 3D.

### `/login`

- **Objectif** : démarrer OAuth et expliquer les permissions ; afficher les erreurs de retour.
- **Données** : `getCurrentUser()` (redirection vers `/dashboard` si déjà connecté), `assertServerConfig()` pour lister les variables manquantes, `safeNextPath()` pour la destination.
- **Paramètres** : `error` (`oauth_not_configured`, `access_denied`, `invalid_state`, `missing_code`, `oauth_failed`, `rate_limited`, autre) et `next`.
- **Structure** : fond `glow` + `grid-bg`, logo, sélecteur de langue, carte centrale, bouton « Continue with GitHub », liste des garanties (mot de passe, scopes, révocation), lien vers la politique de confidentialité.
- **SEO** : titre traduit en `absolute`, `robots: noindex, nofollow`.
- **Responsive** : carte pleine largeur avec padding adaptatif, actions empilées.

### `/s/[slug]` — Skin publique

- **Objectif** : montrer une skin publiée et permettre son installation.
- **Source** : `getPublicSkinBySlug(slug, viewerId)` ; 404 via `notFound()` si absente ou privée.
- **Structure** : header, retour, titre + badge « Community skin », `GithubPreview` du README rendu, carte auteur (avatar, bio, likes, installs, palette), bouton contextuel.
- **Actions** : visiteur non connecté → OAuth avec `next=/s/<slug>` ; propriétaire → éditeur ; autre utilisateur → `InstallSkinButton` (copie dans la bibliothèque) ; lien marketplace.
- **SEO** : `generateMetadata` avec titre/description dérivés de la skin, canonical, Open Graph et Twitter.
- **Responsive** : deux colonnes en `lg`, empilées en mobile.

### `/theme/[slug]` — Thème public

- **Objectif** : exposer un thème communautaire, son rendu README, sa démo GitHub Pages et ses métadonnées.
- **Source** : `getPublicTheme(slug, viewerId)`, `getActiveSkin()` éventuelle, `buildThemeSite()`.
- **Structure** : en-tête + catégorie + version, `ThemePreview`, `ThemeSitePreview` en iframe `srcdoc`, carte auteur, actions publiques (téléchargement JSON/ZIP, like, note, application à une skin), tableau de compatibilité README/Pages, détails de composition et d’animations.
- **SEO** : canonical, Open Graph, Twitter, 404 metadata si absent.
- **Responsive** : colonne principale + colonne latérale 340 px en `xl`.

### `not-found.tsx`

- **Objectif** : 404 globale.
- **Contenu** : logo, code `404`, titre et corps traduits, bouton retour accueil, bouton modèles.
- **Note** : le bouton « browse templates » pointe vers `/dashboard/templates`, donc un visiteur non connecté sera redirigé vers `/login` par le middleware.

## Pages du dashboard

### `/dashboard` — Vue d’ensemble

- **Données** : `getDashboardData(user.id)` (skins, skin active, déploiements, nombre de versions), `getSkinVersions()`, profil utilisateur, README rendu de la skin active.
- **Structure** : salutation localisée, boutons « New skin » et « Apply to GitHub », quatre cartes de statistiques (skin active, skins sauvegardées, déploiements réussis, snapshots), aperçu du profil GitHub, liste des skins récentes, derniers déploiements et versions, cartes de raccourcis.
- **Interactions** : navigation vers éditeur, marketplace, thèmes, audit, santé projet ; publication directe de la skin active.
- **États** : aucun état client global ; données lues au rendu serveur.
- **SEO** : titre traduit `nav.overview`, page privée noindex via layout.

### `/dashboard/skins` — Mes skins

- **Données** : `listSkins(user.id)`.
- **Structure** : en-tête « Library / My Skins », compteur, boutons Templates et New skin ; état vide avec deux actions ; grille de `SkinCard` (aperçu, statut actif/public, actions).
- **Interactions** : création, édition, duplication, suppression, visibilité, activation, like, partage public selon les actions de la carte.

### `/dashboard/templates` — Modèles

- **Données** : `SKIN_TEMPLATES` (10).
- **Structure** : compteur, titre, bouton « Blank skin », grille de `TemplateCard`.
- **Interactions** : création d’une skin à partir d’un modèle ou vierge via `NewSkinButton`/`createSkin`.
- **Note** : `requireUser()` est appelé sans utiliser l’utilisateur ; l’accès reste protégé.

### `/dashboard/editor` — Redirection

- Redirige vers `/dashboard/editor/<id>` de la skin active, sinon vers `/dashboard/skins`.

### `/dashboard/editor/[id]` — Éditeur de skin

- **Source** : `getSkin(user.id, id)` ; 404 si absente. Le profil et les statistiques viennent de la session.
- **Structure** : barre supérieure (retour, nom, état « dirty », sauvegarde, publication, générateur IA), onglets `Identity`, `Theme`, `Header`, `Widgets`, `Content`, panneau d’édition et aperçu GitHub.
- **Champs principaux** : nom/description, nom affiché, titre, bio, localisation, site, email, réseaux sociaux (10 plateformes), palette (6 presets + couleurs), mode, séparateur, variante d’en-tête, bannière, lignes de typing, avatar, widgets, stack technique (40 choix), sections libres, Markdown personnalisé.
- **États** : `config`, `name`, `description`, `tab`, `mobileView`, `saving`, `applySignal`, `savedSnapshot`; `dirty` calculé par comparaison JSON.
- **Raccourcis** : `Ctrl/Cmd+S` sauvegarde si modifié.
- **Actions** : `updateSkin`, `ApplyToGithub` (dialogue de diff), `AiGeneratorDialog`.
- **Responsive** : bascule éditeur/aperçu sur mobile, deux colonnes sur grand écran.

### `/dashboard/readme-builder`

- **Source** : `listSkins(user.id)` et profil de session.
- **Structure** : sélection de skin, barre d’extraits (H1, H2, gras, lien, image, badge, tableau, liste, citation, code, séparateur), zone Markdown, aperçu GitHub, vue brute, bouton IA, sauvegarde.
- **État** : skin sélectionnée, `markdown`, `savedMarkdown`, `pending`, `mobileView`; confirmation avant de changer de skin si des modifications sont non enregistrées.
- **Action** : `updateSkin` avec `config.customMarkdown` mis à jour.
- **SEO** : titre « README Builder ».

### `/dashboard/widgets`

- **Source** : `getActiveSkin(user.id)`, `WIDGET_CATALOG`, `TECH_CATALOG`.
- **Structure** : bandeau de configuration de la skin active, grille des 7 widgets avec icône, source, description, `WidgetToggle`, badge d’état ; carte « Technology badges » listant les 40 technologies.
- **Interactions** : `setWidgetEnabled(skinId, widgetId, enabled)` ; redirection vers l’éditeur pour personnaliser.
- **État vide** : alerte si aucune skin active, bouton vers la création.

### `/dashboard/integration`

- **Source** : `GitHubConnection`, `getGithubToken()`, `inspectProfileRepository()`.
- **Structure** : état de connexion, compte GitHub, scopes, âge de la connexion, état du dépôt `username/username` et du README, bouton de resynchronisation (`syncProfileForm`), bouton de déconnexion, carte « What we can and cannot do ».
- **Gestion d’erreur** : si l’API GitHub échoue, la page affiche l’URL du dépôt et le message d’erreur sans faire échouer le rendu.
- **Actions** : reconnexion, déconnexion (`disconnectGithub`), synchronisation.

### `/dashboard/settings`

- **Source** : utilisateur, `connection`, compteurs Prisma, `translationCoverage()`.
- **Structure** : carte compte (avatar, nom, email, localisation, compteurs, date d’inscription), publication (`AutoSyncForm`), données et vie privée, langue (`LanguageSelector variant="settings"` + couverture par locale), connexion GitHub, zone sensible (`DisconnectButton`).
- **Actions** : `updateSettings` (auto-sync), `disconnectGithub`, changement de langue immédiat.
- **SEO** : titre traduit, page privée.

### `/dashboard/themes`

- **Source** : `listUserThemes`, `getActiveSkin`, `listPublicThemes`, `BUILTIN_THEMES`.
- **Paramètres** : `tab` (`library` par défaut, `community`), `category`, `q`, `fav=1`, `sort` (`recent`, `popular`, `downloads` côté requête).
- **Structure** : en-tête avec compteurs, boutons Mixer/Import/New, onglets Library/Community, filtre favoris, recherche, catégories, grille de `ThemeLibraryCard` ou `CommunityThemeCard`, états vides.
- **Interactions** : recherche et filtres par URLs, favoris, ouverture du builder, export, like, publication.

### `/dashboard/themes/new`

- **Source** : `defaultThemeDocument`, `BUILTIN_THEMES`, thèmes personnels.
- **Structure** : `ThemeBuilder` en mode création, avec possibilité de partir d’un thème intégré ou vierge.
- **Action** : `createTheme` puis sauvegarde/autosave.

### `/dashboard/themes/[id]`

- **Source** : `getThemeForUser(user.id, id)` ; si l’identifiant commence par `builtin:`, le thème intégré correspondant est chargé.
- **Structure** : `ThemeBuilder` avec onglets de couleurs, mise en page, animations, typographie, composants, bannière, widgets, avancé, JSON.
- **Fonctions** : undo/redo, autosave, sauvegarde versionnée, comparaison, export JSON/ZIP, publication GitHub, application à une skin.
- **SEO** : titre « Theme Builder ».

### `/dashboard/themes/import`

- **Source** : aucun chargement serveur hormis l’utilisateur.
- **Structure** : `ThemeImporter` avec import JSON (coller/uploader), ZIP, URL HTTPS et dépôt GitHub.
- **Sécurité fonctionnelle** : validation Zod, refus des scripts/HTML/`javascript:`, limite 200 KB, archive 5 MB, HTTPS obligatoire, résolution DNS et redirections contrôlées côté serveur.

### `/dashboard/themes/mixer`

- **Source** : `listUserThemes`, `BUILTIN_THEMES`.
- **Structure** : `ThemeMixer` avec thème de base, palette secondaire, style de composants, fond, pack de mouvement, aperçu et conflits signalés.
- **Action** : `mixTheme()` puis `createTheme` pour enregistrer le résultat comme thème normal.

### `/dashboard/audit`

- **Source** : connexion GitHub, jeton, 20 derniers `ProfileSnapshot`.
- **Structure** : `ProfileAuditDashboard` avec formulaire de positionnement, lancement de l’audit, score global et par catégorie, constats, corrections de bio avant/après, sélection de projets, choix d’un des 5 styles de README, aperçu, confirmation d’application, historique des snapshots et restauration.
- **Prérequis** : GitHub connecté pour lancer l’audit ; scope `user` pour modifier la bio.
- **Actions** : `runProfileAudit`, `generateAuditReadme`, `applyAuditChanges`, `restoreProfileSnapshot`.

### `/dashboard/project-health`

- **Source** : connexion GitHub et jeton ; le composant charge ensuite les dépôts.
- **Structure** : `ProjectHealthDashboard` avec sélection de dépôt, mode `quick`/`full`, lancement du scan, score global, couverture, scores par catégorie, filtres sévérité/catégorie, liste des constats, détail avec fichier/ligne/confiance, propositions de correctifs, historique des 10 derniers scans, export JSON/Markdown.
- **Prérequis** : GitHub connecté ; scope `repo` pour les dépôts privés.
- **Actions** : `listAuditableRepositories`, `scanRepositoryHealth`, `applyHealthFixes`, `listRepoAudits`, `exportHealthReport`.

### `/dashboard/deployments`

- **Source** : `getDeployments(user.id, 40)`, 40 dernières `SkinVersion`.
- **Structure** : compteurs succès/total, tableau de publication (skin, dépôt, commit, statut, date), liste des versions avec `VersionRow` (restaurer, supprimer, prévisualiser).
- **Actions** : `restoreVersion`, `deleteVersion`.
- **États vides** : aucun déploiement / aucun snapshot.

## Layouts et états de chargement

### `src/app/layout.tsx`

- Définit `<html lang={locale} dir={dir}>`, la police Inter, les métadonnées globales, les icônes, Open Graph/Twitter, le viewport et le lien d’évitement.
- Injecte le JSON-LD du site (`buildSiteGraph`), le footer global et le `Toaster` Sonner.
- Le footer est rendu sur **toutes** les pages, y compris le dashboard.

### `src/app/dashboard/layout.tsx`

- Vérifie la session (`redirect("/login")` si absente).
- Charge l’existence d’une connexion GitHub.
- Enveloppe l’application dans `I18nProvider`.
- Affiche `DashboardSidebar`, `DashboardTopbar`, puis `<main id="main">`.
- `dynamic = "force-dynamic"`, `robots: noindex, nofollow`.

### `src/app/dashboard/loading.tsx`

- Affiche des squelettes pendant le chargement des segments dashboard.

## Métadonnées SEO par page

| Page | Titre | Indexation |
| --- | --- | --- |
| `/` | template global `GitSkin — ...` | index, follow |
| `/docs` | métadonnées dédiées | index, follow |
| `/login` | `t("auth.title")` en absolu | noindex, nofollow |
| `/s/[slug]` | `<skin> — GitHub skin by @auteur` | index, follow |
| `/theme/[slug]` | `<theme> — GitHub theme by @auteur` | index, follow |
| dashboard | titres statiques ou traduits | noindex via layout + en-tête `X-Robots-Tag` |
| API | — | `X-Robots-Tag: noindex, nofollow` |

## Routes absentes

Le code ne contient pas :

- de route `/admin` ni de notion de rôle ;
- de route localisée `/fr`, `/es`, etc. ;
- de route de paiement ou d’abonnement ;
- de route de recherche globale ;
- de route `/api/health` ou `/api/webhooks`.
