# 05 — Documentation des composants

## Classification

| Catégorie | Composants |
| --- | --- |
| Globaux / structure | `site-header`, `site-footer`, `logo`, `reveal`, `back-to-top`, `json-ld` |
| Primitives réutilisables | `ui/button`, `ui/card`, `ui/badge`, `ui/input`, `ui/dialog`, `ui/label`, `ui/tabs`, `ui/switch`, `ui/skeleton` |
| Shell dashboard | `dashboard/sidebar`, `dashboard/topbar` |
| Éditeurs | `editor/skin-editor`, `editor/readme-builder`, `editor/fields`, `editor/ai-generator-dialog` |
| Thèmes | `themes/theme-builder`, `theme-library-card`, `community-theme-card`, `theme-preview`, `theme-preview-dialog`, `theme-thumbnail`, `theme-site-preview`, `theme-importer`, `theme-mixer`, `theme-public-actions` |
| Dashboard / actions | `apply-to-github`, `new-skin-button`, `skin-card`, `template-card`, `marketplace-card`, `version-row`, `widget-toggle`, `auto-sync-form`, `disconnect-button` |
| Audit / santé | `audit/profile-audit`, `health/project-health` |
| Rendu et aperçu | `github-preview`, `markdown`, `template-thumbnail`, `landing/live-demo` |
| i18n | `i18n/language-selector`, `i18n/locale-attributes` |
| Public / icônes | `public/install-skin-button`, `icons/github-icon` |

Tous les composants interactifs sont des composants clients (`"use client"`). Les composants de structure du dashboard (`topbar`, `site-footer`) peuvent être asynchrones et rendus côté serveur.

## Composants globaux

### `SiteHeader`

- **Fichier** : `src/components/site-header.tsx`
- **Type** : client, global, navigation publique.
- **Props** : `{ username?: string | null }`.
- **Rôle** : header sticky avec logo, liens `Features`, `Templates`, `How it works`, `Security`, `Docs`.
- **État** : `open` pour le menu mobile.
- **Comportement** : si `username` est fourni, affiche « Dashboard » ; sinon « Documentation » + « Continue with GitHub » vers `/api/auth/github`.
- **Responsive** : navigation desktop à partir de `lg`, menu déroulant mobile avec `aria-expanded`.
- **Utilisé par** : landing, docs, skins publiques, thèmes publics.

### `SiteFooter`

- **Fichier** : `src/components/site-footer.tsx`
- **Type** : serveur asynchrone, global.
- **Props** : aucune.
- **Données** : `getServerI18n()`, `getSiteLinks()` (dépôt, sponsor, café).
- **Structure** : bloc de soutien conditionnel, colonnes Produit / Ressources / Communauté / Légal, bandeau open source, barre de copyright, retour en haut.
- **Comportement conditionnel** : chaque lien externe est masqué si la variable correspondante est absente ou invalide.
- **Utilisé par** : `src/app/layout.tsx`, donc toutes les pages.

### `Logo`

- **Fichier** : `src/components/logo.tsx`
- **Props** : `variant?: "responsive" | "icon" | "horizontal"`, `className?`, `priority?`, `loading?`.
- **Rôle** : logo GitSkin à partir des assets `public/branding/*`.
- **Utilisé par** : header, footer, login, sidebar, 404.

### `Reveal`

- **Fichier** : `src/components/reveal.tsx`
- **Type** : client, animation.
- **Props** : `children`, `className?`, `delay?` (défaut 0).
- **Rôle** : apparition au scroll via `framer-motion` (`opacity 0→1`, `y 18→0`, une seule fois).
- **Utilisé par** : landing.

### `BackToTop`

- **Fichier** : `src/components/footer/back-to-top.tsx`
- **Props** : `label: string`.
- **Rôle** : bouton de remontée fluide, libellé traduit.
- **Utilisé par** : footer.

### `JsonLd`

- **Fichier** : `src/components/seo/json-ld.tsx`
- **Props** : `data: JsonLdObject`.
- **Rôle** : injecte un `<script type="application/ld+json">`.
- **Utilisé par** : layout global, landing, docs.

### `Github` (icône)

- **Fichier** : `src/components/icons/github-icon.tsx`
- **Props** : `React.SVGProps<SVGSVGElement>`.
- **Rôle** : icône GitHub inline, sans dépendance externe.

## Primitives UI

| Composant | Fichier | API | Variantes / détails |
| --- | --- | --- | --- |
| `Button`, `buttonVariants` | `ui/button.tsx` | `ButtonProps` = attributs bouton + variantes + `asChild` | `primary`, `secondary`, `outline`, `ghost`, `danger`, `success`, `link` ; tailles `sm`, `md`, `lg`, `icon` |
| `Card` + sous-composants | `ui/card.tsx` | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` | surface `rounded-2xl border bg-card shadow-card` |
| `Badge` | `ui/badge.tsx` | `BadgeProps` | `default`, `accent`, `success`, `warning`, `danger` |
| `Input`, `Textarea`, `Select` | `ui/input.tsx` | attributs HTML natifs | classe `.input-base`, `h-10`, redimensionnement vertical pour le textarea |
| `Dialog` + sous-composants | `ui/dialog.tsx` | Radix Dialog | overlay flouté, contenu centré `max-w-lg`, fermeture accessible |
| `Label` | `ui/label.tsx` | Radix Label | libellé de formulaire |
| `Tabs` + sous-composants | `ui/tabs.tsx` | Radix Tabs | liste, trigger, content stylés |
| `Switch` | `ui/switch.tsx` | Radix Switch | piste 40×22, thumb animé, `data-state` |
| `Skeleton` | `ui/skeleton.tsx` | `{ className? }` | bloc animé `shimmer` |

## Shell dashboard

### `DashboardSidebar`

- **Fichier** : `src/components/dashboard/sidebar.tsx`
- **Props** : aucune.
- **Navigation** : deux groupes traduits (`nav.workspace`, `nav.developerTools`) ; entrées Overview, Profile Audit, My Skins, Skin Editor, Theme Studio, README Builder, Widgets, Templates, Marketplace, Integration, Deployments, Settings, Project Health.
- **État** : `open` pour le tiroir mobile.
- **Comportement** : lien actif calculé avec `usePathname()` (égalité stricte pour `/dashboard`, préfixe sinon), `aria-current="page"`.
- **Bas de sidebar** : sélecteur de langue, lien Docs, version `v0.1 · MIT licensed`.
- **Déconnexion** : formulaire `action={logout}`.
- **Responsive** : barre mobile sticky + tiroir `280px`, sidebar fixe `248px` à partir de `lg`.

### `DashboardTopbar`

- **Fichier** : `src/components/dashboard/topbar.tsx`
- **Type** : serveur asynchrone.
- **Props** : `username`, `avatar`, `name`, `connected`.
- **Contenu** : fil d’Ariane « Workspace / username », badge connecté/déconnecté, sélecteur de langue, formulaire de synchronisation du profil, menu utilisateur (`<details>`), liens Intégration/Paramètres, déconnexion.
- **Responsive** : masqué sous `lg` (le header mobile de la sidebar prend le relais).

## Éditeurs

### `SkinEditor`

- **Fichier** : `src/components/editor/skin-editor.tsx`
- **Type** : client, composant central de l’édition de skin.
- **Props** :
  ```ts
  {
    skin: { id; name; description; config: SkinConfig; isActive; isPublic; slug };
    profile: { username; name; avatar; bio; location; blog; email };
    stats: { followers; following; repos };
    autoSync?: boolean;
  }
  ```
- **États** : `config`, `name`, `description`, `tab`, `mobileView`, `saving`, `applySignal`, `savedSnapshot`.
- **Hooks** : `useState`, `useMemo`, `useEffect` (raccourci Ctrl/Cmd+S), `useRouter`.
- **Sections** : Identité, Thème, En-tête, Widgets, Contenu.
- **Événements** : sauvegarde, changement d’onglet, ajout/suppression de réseau social, sélection de techno, ajout/suppression de section, ouverture IA, publication.
- **Données retournées** : aucune ; mutations via `updateSkin`.
- **Dépendances** : `GithubPreview`, `ApplyToGithub`, `AiGeneratorDialog`, `fields`, `Button`, `Badge`, `Input`, `Textarea`, `sonner`.
- **Responsive** : onglets et bascule Éditeur/Aperçu en mobile.

### `ReadmeBuilder`

- **Fichier** : `src/components/editor/readme-builder.tsx`
- **Props** : `skins: BuilderSkin[]`, `initialSkinId: string | null`, `profile: BuilderProfile`.
- **État** : `selectedId`, `markdown`, `savedMarkdown`, `pending`, `mobileView`; `dirty` par comparaison.
- **Fonctions** : insertion d’extraits à la position du curseur, changement de skin avec confirmation, sauvegarde, génération IA.
- **Rendu** : aperçu via `GithubPreview` et vue brute.
- **Comportement** : le Markdown est stocké dans `SkinConfig.customMarkdown` de la skin sélectionnée.

### `fields.tsx`

| Export | Props | Rôle |
| --- | --- | --- |
| `Field` | `label`, `hint?`, `children` | libellé + aide + contenu |
| `ColorField` | `label`, `value`, `onChange`, `hint?` | champ texte + sélecteur de couleur |
| `ToggleRow` | `label`, `description?`, `checked`, `onChange` | ligne avec `Switch` |
| `PanelSection` | `title`, `description?`, `children` | section de panneau |

### `AiGeneratorDialog`

- **Fichier** : `src/components/editor/ai-generator-dialog.tsx`
- **Props** : `{ onGenerated: (markdown: string) => void; context?: "readme" | "about" }`.
- **État** : `open`, `role`, `skills`, `highlights`, `tone`, `pending`, `error`, `draft`.
- **Appel** : `POST /api/ai/readme` avec `role`, `skills`, `highlights`, `tone` (`professional`, `friendly`, `concise`, `playful`).
- **Comportement** : aperçu du brouillon, bouton d’insertion, gestion des erreurs 401/413/422/429/502/503.
- **Utilisé par** : `SkinEditor`, `ReadmeBuilder`.

## Thèmes

### `ThemeBuilder`

- **Fichier** : `src/components/themes/theme-builder.tsx`
- **Props** :
  ```ts
  {
    initialDocument: ThemeDocument;
    themeId: string | null;
    versions: BuilderVersion[];
    compareOptions: CompareOption[];
    activeSkinId: string | null;
    starterSource?: string;
  }
  ```
- **État** : document courant, piles `past`/`future`, onglet actif, JSON synchronisé, statut d’enregistrement, version en cours, vue mobile, thème de comparaison, texte JSON et erreurs, brouillon local, dialogue GitHub, nom de dépôt, résultat de publication.
- **Fonctions** : `commit`, `patch`, `patchColors`, `patchTypography`, `patchComponents`, `patchBanner`, `patchWidgets`, `patchLayout`, `patchAnimations`, `undo`, `redo`, `persist`, `applyNow`, `applyJson`, `restore`, `downloadJson`, `publishToGithub`.
- **Autosave** : brouillon local puis sauvegarde différée ; la sauvegarde explicite crée une version.
- **Raccourcis** : Ctrl/Cmd+S (sauvegarde versionnée), Ctrl/Cmd+Z (undo), Ctrl/Cmd+Shift+Z ou Ctrl/Cmd+Y (redo), ignorés lorsque le focus est dans un champ.
- **Aperçu** : `ThemePreview`, comparaison `ThemeCompare`, aperçu Pages `ThemeSitePreview`.
- **Responsive** : bascule éditeur/aperçu mobile.

### `ThemeLibraryCard`

- **Fichier** : `src/components/themes/theme-library-card.tsx`
- **Props** : `{ item: LibraryThemeItem; activeSkinId: string | null }`.
- **État** : `previewOpen`, `menuOpen`, `pending`.
- **Actions** : prévisualiser, éditer, dupliquer, exporter JSON/ZIP, appliquer à la skin active ou à une autre skin, publier/dépublier, favori, supprimer.
- **Données** : thème intégré (`builtin:slug`) ou personnel (id cuid).

### `CommunityThemeCard`

- **Props** : `{ item: CommunityThemeItem }`.
- **Rôle** : carte de galerie publique avec auteur, catégorie, likes, notes, téléchargements, lien `/theme/<slug>`.

### `ThemePreview`

- **Fichier** : `src/components/themes/theme-preview.tsx`
- **Props** : `{ theme: ThemeDocument; className?; compact?: boolean }`.
- **Rôle** : simule un profil GitHub complet avec le thème : bannière, avatar, Markdown généré, cartes de statistiques, langages, palette, variables CSS scopées.
- **Dépendances** : `renderReadme`, `themePreviewConfig`, `buildPreviewCss`, `resolveAnimations`.
- **Variante** : `ThemeCompare` avec `left`, `right`, `leftLabel?`, `rightLabel?`.

### `ThemePreviewDialog`

- **Props** : `open`, `onOpenChange`, `theme`, `name`, `description?`, `footer?`.
- **Rôle** : dialogue de prévisualisation réutilisable.

### `ThemeThumbnail`

- **Props** : `{ theme: ThemeDocument; className? }`.
- **Rôle** : vignette compacte respectant palette, rayon, typographie et composition.

### `ThemeSitePreview`

- **Props** : `{ standalone: string; label: string; className? }`.
- **Rôle** : iframe `srcdoc` sandboxée du site statique généré par `buildThemeSite`, avec deux boutons `Desktop` (largeur pleine) et `Mobile` (390 px) et un rechargement par changement de clé.

### `ThemeImporter`

- **Props** : aucune.
- **Modes** : `file`, `url`, `github`.
- **État** : mode, contenu JSON, fichier, URL/dépôt, chargement, erreurs, avertissements de migration.
- **Actions** : lecture locale de JSON/ZIP (JSZip), `previewRemoteTheme`, `importTheme`.
- **Sécurité** : aucune exécution de script ; validation par `parseThemeDocument`.

### `ThemeMixer`

- **Props** : `{ bases: MixerBase[] }`.
- **État** : base, palette secondaire, style de composants, fond, pack de mouvement, résultat, conflits, nom.
- **Fonctions** : `mixTheme`, `randomMixIds`, `createTheme`.
- **Rôle** : composer un thème sans éditer chaque token.

### `ThemePublicActions`

- **Props** : `themeId`, `slug`, `isOwn`, `initialLiked`, `initialLikes`, `initialRating`, `initialRatingCount`, `myRating`, `signedIn`, `activeSkinId`.
- **Actions** : like (`toggleThemeLike`), note 1–5 (`rateTheme`), téléchargement JSON/ZIP, application à une skin (`applyTheme`), édition si propriétaire.

## Composants dashboard et actions

| Composant | Props principales | Comportement |
| --- | --- | --- |
| `ApplyToGithub` | `skinId`, `label?`, `size?`, `variant?`, `className?`, `iconOnly?`, `disabled?`, `openSignal?` | Prépare le déploiement, affiche le diff, gère création de dépôt, confirmation et résultat ; ouverture programmable via `openSignal` |
| `NewSkinButton` | `variant?`, `size?`, `label?`, `defaultTemplate?` | Dialogue de création (nom + modèle), appelle `createSkin`, redirige vers l’éditeur |
| `SkinCard` | `{ skin: SkinRecord }` | Aperçu de skin, statut actif/public, actions éditer/dupliquer/supprimer/activer/partager/liker |
| `TemplateCard` | `{ template: SkinTemplate }` | Vignette, catégorie, description, tags, bouton « Use template » |
| `MarketplaceCard` | `{ skin: MarketplaceSkin }` | Carte publique avec auteur, likes, installs, lien `/s/<slug>`, installation |
| `VersionRow` | `id`, `skinName`, `skinId`, `version`, `createdAt`, `message`, `content` | Affiche un snapshot, permet prévisualisation, restauration, suppression |
| `WidgetToggle` | `{ skinId, widgetId, enabled }` | Switch optimiste + `setWidgetEnabled`, rollback et toast en cas d’erreur |
| `AutoSyncForm` | `{ initial: boolean }` | Active/désactive la synchronisation automatique via `updateSettings` |
| `DisconnectButton` | `{ label? }` | Confirmation puis `disconnectGithub` |

## Audit et santé

### `ProfileAuditDashboard`

- **Fichier** : `src/components/audit/profile-audit.tsx`
- **Props** : `username`, `connected`, `scopes`, `initialSnapshots: SnapshotSummary[]`.
- **État** : positionnement, rapport, `auditId`, erreur, bio choisie, style de README, projets sélectionnés, aperçu, case « appliquer le README », dialogue de confirmation, chargement, résultat.
- **Sections** : formulaire de lancement, score global, scores par catégorie, constats par sévérité, corrections de bio avant/après, classement de projets, génération README, confirmation, snapshots.
- **Actions** : `runProfileAudit`, `generateAuditReadme`, `applyAuditChanges`, `restoreProfileSnapshot`.
- **Comportement** : si `connected` est faux, l’audit est bloqué avec explication ; si le scope `user` manque, la modification de bio est désactivée mais la lecture reste possible.

### `ProjectHealthDashboard`

- **Fichier** : `src/components/health/project-health.tsx`
- **Props** : `{ connected: boolean }`.
- **État** : dépôts, chargement, dépôt sélectionné, mode, scan en cours, rapport, propositions, historique, audit courant, erreur, filtres sévérité/catégorie, constat actif, correctifs sélectionnés, application, résultat, affichage des checks, aperçu de correctif.
- **Sections** : sélection dépôt/mode, score et couverture, catégories, filtres, tableau des constats, panneau de détail, moteur de correctifs, historique, exports.
- **Actions** : `listAuditableRepositories`, `scanRepositoryHealth`, `applyHealthFixes`, `listRepoAudits`, `exportHealthReport`.
- **Comportement** : un score `null` est affiché comme non évalué ; la couverture est toujours visible.

## Rendu, aperçu et divers

### `GithubPreview`

- **Fichier** : `src/components/github-preview.tsx`
- **Props** :
  ```ts
  {
    profile: {
      username; name; avatar; bio; location;
      followers?; following?; repos?;
    };
    readme: string;
    className?: string;
    compact?: boolean;
  }
  ```
- **Rôle** : reproduit l’en-tête de profil GitHub (avatar, nom, bio, statistiques, onglets) et rend le README via `Markdown` dans un conteneur `#0D1117`.
- **Utilisé par** : dashboard, éditeur, builder README, skins publiques.

### `Markdown`

- **Fichier** : `src/components/markdown.tsx`
- **Props** : `{ content: string; className?: string }`.
- **Pipeline** : `react-markdown` + `remark-gfm` + `rehype-raw` + `rehype-sanitize` (schéma restrictif) + `demoteReadmeH1`.
- **Sécurité** : HTML brut autorisé mais sanitizé ; les liens et images sont filtrés par le schéma.
- **Utilisé par** : `GithubPreview`.

### `TemplateThumbnail`

- **Props** : `{ template: SkinTemplate; className? }`.
- **Rôle** : miniature graphique générée à partir de la palette et de l’en-tête du modèle, sans capture d’écran.

### `LiveDemo`

- **Fichier** : `src/components/landing/live-demo.tsx`
- **Props** : aucune.
- **Rôle** : démonstration interactive de la landing (palette, aperçu) construite côté client.

### `LocaleAttributes` et `LanguageSelector`

- `LocaleAttributes` synchronise `<html lang>` et `<html dir>` côté client.
- `LanguageSelector` a deux variantes : `compact` (header/sidebar) et `settings` (liste radio avec couverture).
- Props : `{ variant?: "compact" | "settings"; className? }`.
- Effet : `setLocale()` met à jour i18next, le DOM, le cookie, `localStorage`, puis `router.refresh()`.

### `InstallSkinButton`

- **Props** : `{ skinId: string }`.
- **Rôle** : installe une copie d’une skin publique via `installSkin`, avec état de chargement.

## Dépendances transverses

- `cn()` (`src/lib/utils.ts`) est utilisé dans presque tous les composants.
- `sonner` fournit les toasts ; le `Toaster` est monté une seule fois dans le layout racine.
- Les composants clients importent directement les Server Actions avec `@/server/actions/*`.
- Aucun contexte React global hormis `I18nProvider` (langue) ; pas de contexte d’authentification côté client.
