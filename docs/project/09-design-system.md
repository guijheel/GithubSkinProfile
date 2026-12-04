# 09 — Design system et identité visuelle

## Principe général

L’interface repose sur un thème sombre unique, des surfaces anthracite, un accent violet et une typographie Inter. Les tokens sont définis dans `tailwind.config.ts`, les classes composites dans `src/app/globals.css`, et les primitives dans `src/components/ui/`.

## Couleurs

### Palette de base

| Token | Valeur | Usage |
| --- | --- | --- |
| `background` | `#09090B` | fond global |
| `surface` | `#121216` | surfaces secondaires, barres |
| `card` | `#18181B` | cartes, panneaux |
| `border` | `#27272A` | bordures par défaut |
| `foreground` | `#FAFAFA` | texte principal |
| `muted` | `#A1A1AA` | texte secondaire |
| `accent.DEFAULT` | `#7C5CFC` | accent principal |
| `accent.foreground` | `#FFFFFF` | texte sur accent |
| `accent.soft` | `#2A2440` | fonds atténués violets |
| `blue.DEFAULT` | `#3B82F6` | accent secondaire |
| `blue.soft` | `#16233D` | fonds bleutés |
| `success` | `#22C55E` | succès, états connectés |
| `danger` | `#EF4444` | erreurs, zone sensible |

### Couleurs d’interface complémentaires

| Valeur | Contexte |
| --- | --- |
| `#0B0B0E` | sidebar, footer, aperçus de thème |
| `#0D1117` | fond GitHub de l’aperçu |
| `#0E0E11` | fond des inputs |
| `#131317` | fond des dialogues et menus |
| `#1C1C21` | bouton secondaire |
| `#232329` | survol du bouton secondaire |
| `#2E2E35` | piste de switch inactive |
| `#2F2F36` / `#3F3F46` | scrollbar, bordures de survol |
| `#6B6B76` | placeholder |
| `#6E6E78` | icônes inactives |
| `#7A7A85` | texte très discret |
| `#8E8E98` | libellés de groupe |
| `#B7A6FF` | accent clair (badges, dégradés) |
| `#C4B5FD` / `#60A5FA` | dégradé du titre hero |
| `#F59E0B` / `#FBBF24` / `#FCD34D` | avertissements |
| `#FCA5A5` | texte d’erreur adouci |

### Couleurs sémantiques des composants

- **Badge** : `default` (gris), `accent` (violet), `success` (vert), `warning` (ambre), `danger` (rouge).
- **Bouton** : `primary` violet `#6D4AEB` (survol `#5E3ED6`), `secondary` anthracite, `outline`, `ghost`, `danger`, `success`, `link`.
- **Thèmes** : chaque thème fournit ses propres tokens ; ils ne modifient jamais les couleurs de l’application, seulement l’aperçu et le rendu exporté.

### Contrastes et focus

- `:focus-visible` : contour `2px solid #7C5CFC`, offset `2px`.
- `::selection` : violet translucide.
- Le texte principal est blanc cassé sur fond quasi noir ; le texte secondaire `#A1A1AA` est réservé aux informations non critiques.

## Typographies

| Élément | Valeur |
| --- | --- |
| Famille | `var(--font-inter), Inter, system-ui, sans-serif` |
| Chargement | `next/font/google`, subset latin, `display: swap` |
| Monospace | `ui-monospace, SFMono-Regular, Menlo, monospace` |
| Features | `"cv02", "cv03", "cv04", "cv11"` activées sur `body` |

### Hiérarchie constatée

| Niveau | Classes typiques |
| --- | --- |
| Hero | `text-5xl sm:text-6xl lg:text-7xl font-semibold tracking-[-0.03em]` |
| Titre de page dashboard | `text-2xl sm:text-3xl font-semibold tracking-tight` |
| Titre de section landing | `text-3xl sm:text-4xl font-semibold tracking-tight` |
| Titre de carte | `text-base font-semibold tracking-tight` |
| Corps | `text-sm leading-relaxed` |
| Métadonnée | `text-xs`, `text-[11px]`, `text-[10px] uppercase tracking-[0.16em]` |
| Code / hash | `font-mono text-[11px]` |

## Espacements et géométrie

| Token | Valeur |
| --- | --- |
| `rounded-xl` | `0.875rem` |
| `rounded-2xl` | `1.125rem` |
| Rayon des boutons/inputs | `rounded-lg` (0.5rem) |
| Rayon des badges | `rounded-full` |
| Largeur de contenu | `max-w-7xl` avec `.container-page` (`px-5 sm:px-8`) |
| Largeur dashboard | `max-w-[1400px]`, padding `px-4 sm:px-6 lg:px-8` |
| Sidebar | `248px` |
| Gaps courants | `gap-2`, `gap-3`, `gap-4`, `gap-5`, `gap-6` |
| Padding de carte | `p-5 sm:p-6` |

## Ombres

| Token | Valeur | Usage |
| --- | --- | --- |
| `shadow-card` | `0 1px 0 0 rgba(255,255,255,0.03) inset, 0 20px 40px -32px rgba(0,0,0,0.9)` | cartes |
| `shadow-glow` | `0 0 0 1px rgba(124,92,252,0.25), 0 20px 60px -20px rgba(124,92,252,0.45)` | éléments accentués (token disponible) |
| Bouton primaire | `0 8px 24px -12px rgba(124,92,252,0.9)` | élévation |
| Hover de carte | `0 24px 60px -30px rgba(124,92,252,0.45)` | `.card-hover` |

## Composants d’interface

### Boutons

- Hauteurs : `sm` 32 px, `md` 40 px, `lg` 48 px, `icon` 36×36.
- Texte `text-sm` (ou `text-xs` en `sm`, `text-[15px]` en `lg`).
- Icônes `size-4`, espacement `gap-2`.
- Transition 200 ms, `active:scale-[0.99]` sur le primaire.
- `asChild` permet de rendre un lien avec l’apparence d’un bouton.

### Cartes

- `rounded-2xl border border-border bg-card shadow-card`.
- En-tête `p-5 sm:p-6`, contenu sans padding supérieur, pied de carte aligné.
- Variante interactive `.card-hover` : translation `-0.5` et ombre violette.

### Formulaires

- `.input-base` : largeur pleine, `rounded-lg`, fond `#0E0E11`, bordure, texte `text-sm`, focus anneau violet.
- `Input` : hauteur 40 px.
- `Textarea` : hauteur minimale 96 px, redimensionnement vertical.
- `Select` : hauteur 40 px, curseur pointeur.
- `Field` : libellé + aide + contenu ; `ColorField` combine texte et color picker.
- `ToggleRow` : libellé, description et `Switch`.

### Dialogues

- Radix Dialog, overlay `bg-black/70 backdrop-blur-sm`.
- Contenu centré, largeur `calc(100%-2rem)` max `max-w-lg`, hauteur max `90vh`, scroll interne.
- Titre `text-lg font-semibold`, description `text-sm text-muted`.
- Fermeture en haut à droite, bouton `aria-label="Close"`.

### Navigation

- Header public sticky, hauteur 64 px, fond `bg-background/80` + `backdrop-blur-xl`.
- Sidebar dashboard fixe, fond `#0B0B0E`, bordure côté fin.
- Topbar dashboard sticky, hauteur 64 px, masquée en mobile.
- Liens actifs : fond blanc 6 %, texte principal, icône accent.

### Badges et états

- Badge `rounded-full`, texte `11px`, bordure et fond translucides.
- Pastille de statut : point `size-1.5` vert.
- Badges « New » dans la sidebar : fond accent 15 %, texte `#B7A6FF`, `9px`.

### Icônes

- `lucide-react` exclusivement, taille standard `size-4` (16 px), `size-3.5` pour les métadonnées.
- Icône GitHub inline dans `src/components/icons/github-icon.tsx`.

### Squelettes

- `.skeleton` : fond `#1F1F24`, coins `rounded-md`, animation `shimmer`.
- `Skeleton` accepte une classe de dimension.

## Effets visuels

| Classe | Effet |
| --- | --- |
| `.container-page` | largeur max 80rem, padding horizontal responsive |
| `.panel` | carte standard |
| `.grid-bg` | grille de 56 px, masque radial estompé |
| `.glow` | halo radial violet/bleu en haut de page |
| `.skeleton` | shimmer |
| `.card-hover` | élévation et bordure au survol |
| `.input-base` | style de champ |
| `.markdown-body` | rendu GitHub complet |
| `.theme-scope` | variante Markdown pilotée par variables de thème |

## Animations et transitions

### Animations Tailwind

| Nom | Durée | Usage |
| --- | --- | --- |
| `fade-up` | 0,6 s | apparition |
| `shimmer` | 1,6 s infinie | squelettes |
| `float` | 6 s alternée | éléments flottants |
| `pulse-ring` | 2,4 s infinie | point « live » du hero |

### Animations applicatives

- `Reveal` : `framer-motion`, opacité et translation verticale, déclenché une fois à l’entrée dans le viewport, marge `-60px`.
- Transitions hover : 200 à 300 ms, `transition`, `duration-200/300`.
- Dialogues : classes `animate-in` / `animate-out` de Radix.
- Scroll fluide global (`scroll-behavior: smooth`), désactivé sous `prefers-reduced-motion`.

### Animations de thèmes exportés

Le moteur de thème génère du CSS pur (`src/lib/themes/animations.ts`) :

- entrées : `fade-in`, `fade-up`, `fade-down`, `slide-left`, `slide-right`, `zoom-in`, `blur-reveal`, `stagger-reveal` ;
- interactions : glow, lift, boutons magnétiques, scale, bordure animée, dégradé, flottement ;
- effets : glitch, scanlines, bruit, particules, starfield, aurora ;
- fonds animés et timeline par zone (`hero`, `stats`, `cards`, `profile`) ;
- respect strict de `prefers-reduced-motion` ;
- aucune animation JavaScript dans le site exporté.

## Responsive

### Breakpoints

Tailwind par défaut, sans surcharge dans `tailwind.config.ts` :

| Préfixe | Largeur |
| --- | --- |
| `sm` | 640 px |
| `md` | 768 px |
| `lg` | 1024 px |
| `xl` | 1280 px |
| `2xl` | 1536 px |

### Comportements observés

- **Mobile** : header public avec menu déroulant ; sidebar remplacée par une barre sticky de 56 px et un tiroir ; éditeurs avec bascule Éditeur/Aperçu ; grilles en une colonne ; dialogues quasi pleine largeur.
- **Tablette** : grilles à deux colonnes (`sm:grid-cols-2`), sidebar encore masquée jusqu’à `lg`.
- **Desktop** : sidebar 248 px, topbar, contenu à deux ou trois colonnes, aperçus côte à côte.
- **Très grand écran** : largeur dashboard plafonnée à 1 400 px, landing à 80 rem.
- **RTL** : la sidebar utilise `start-0`, `border-e`, le contenu `lg:ps-[248px]` ; les marges logiques Tailwind permettent le miroir en arabe.

## Identité de marque

- Nom affiché : **GitSkin**, avec baseline produit « GitHub Skin Studio ».
- Logo : assets PNG dans `public/branding/` (`gitskin-horizontal*`, `gitskin-icon*`).
- Icônes d’application : `favicon.ico`, `favicon-32.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`.
- Image Open Graph : `og-image.png` 1200×630.
- Accent violet `#7C5CFC`, dégradé hero violet → lavande → bleu.
- Ton visuel : sombre, technique, sobre, avec halos et grilles discretes.

## Règles implicites à respecter

- Ne pas introduire de thème clair global : `color-scheme: dark` et les tokens sont pensés pour le sombre.
- Utiliser les tokens (`bg-card`, `text-muted`, `border-border`) plutôt que des couleurs arbitraires.
- Réserver le violet à l’action principale, à l’état actif et aux accents.
- Conserver les rayons `rounded-lg` pour les contrôles et `rounded-2xl` pour les conteneurs.
- Toute animation doit rester compatible `prefers-reduced-motion`.
- Les aperçus de thème doivent rester scopés (`.theme-scope`) pour ne pas contaminer l’interface.
