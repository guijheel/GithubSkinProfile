# GitHub Skin Studio — Theme Format v1

A theme is a single, versioned JSON document. It is portable between installations, exportable to
ZIP and publishable to a GitHub repository. The canonical schema lives in
`src/lib/themes/schema.ts`; this file documents the contract.

- **Schema version:** `1.1.0` (the parser accepts any `1.x.y` and normalizes to `1.1.0`; 1.0.0
  documents are upgraded with default `layout` and `animations`)
- **Sections:** meta, `colors`, `layout`, `animations`, `typography`, `components`, `banner`,
  `widgets`, `advanced`, `preview`
- **Public JSON Schema:** [`public/theme.schema.json`](./public/theme.schema.json), served at
  `/theme.schema.json`, for independent validators and marketplaces.
- **Configuration limit:** 200 KB
- **Archive limit:** 5 MB (only `theme.json` is read)
- **No code:** themes are data only. Scripts, `javascript:` URLs and HTML are rejected.
- **Compatibility:** missing optional fields receive defaults, so minimal documents stay valid.
- **Ownership:** a theme is presentation. Profile content remains in the skin and is never stored
  in `theme.json`.

## Example

```json
{
  "schemaVersion": "1.1.0",
  "id": "midnight-purple",
  "name": "Midnight Purple",
  "description": "A premium dark purple developer theme",
  "author": "GitHub Skin Studio",
  "version": "1.0.0",
  "category": "dark",
  "tags": ["dark", "purple", "developer"],
  "license": "MIT",
  "colors": {
    "background": "#09090B",
    "surface": "#18181B",
    "card": "#18181B",
    "primary": "#8B5CF6",
    "secondary": "#6366F1",
    "accent": "#C084FC",
    "text": "#FAFAFA",
    "muted": "#A1A1AA",
    "border": "#27272A",
    "link": "#8B5CF6",
    "button": "#7C5CFC",
    "buttonText": "#FFFFFF",
    "badge": "#7C5CFC",
    "gradientFrom": "#7C5CFC",
    "gradientTo": "#3B82F6"
  },
  "typography": {
    "fontFamily": "Inter",
    "headingWeight": 700,
    "bodyWeight": 400,
    "headingSize": 30,
    "bodySize": 15,
    "letterSpacing": 0,
    "lineHeight": 1.6
  },
  "components": {
    "borderRadius": 12,
    "shadows": true,
    "gradients": true,
    "borders": true,
    "borderWidth": 1,
    "spacing": 24,
    "divider": "gradient",
    "icons": "outline",
    "badges": "flat-square",
    "buttons": "solid",
    "cards": "elevated"
  },
  "banner": {
    "variant": "gradient",
    "imageUrl": "",
    "height": 180
  },
  "widgets": {
    "stats": true,
    "languages": true,
    "streak": true,
    "trophies": false,
    "activity": false,
    "visitors": true,
    "showIcons": true,
    "layout": "compact"
  },
  "advanced": {
    "cssVariables": { "--my-token": "#7C5CFC" },
    "markdownStyle": "modern",
    "sectionStyle": "plain"
  },
  "preview": {
    "thumbnail": null,
    "banner": null
  }
}
```

`components.borderRadius` also accepts the string form `"12px"`.

## Fields

### Meta

| Field | Type | Notes |
| --- | --- | --- |
| `schemaVersion` | string | `1.x.y`; other majors are rejected |
| `id` | string? | Stable identifier when exported |
| `name` | string | 1–80 chars, required |
| `description` | string | ≤ 400 chars |
| `author` | string | ≤ 80 chars |
| `authorUrl` | string | ≤ 200 chars |
| `version` | semver | `1.0.0` |
| `category` | enum | See categories below |
| `tags` | string[] | ≤ 8, each ≤ 24 chars |
| `license` | enum | `MIT`, `Apache-2.0`, `CC0-1.0`, `CC-BY-4.0`, `Proprietary` |

### Categories

`dark`, `light`, `minimalist`, `cyberpunk`, `neon`, `retro`, `gaming`, `anime`, `nature`, `ocean`,
`space`, `glassmorphism`, `gradient`, `terminal`, `professional`, `creative`, `monochrome`, `custom`.

### Colors

All colors are 3- or 6-digit hex values. They are applied to the generated README surfaces
(banners, stats cards, badges, dividers) and to the Theme Studio preview.

### Layout — composition

`layout.composition` picks the **structure** of the generated GitHub Pages site. Two themes with
identical colors but different compositions do not look alike: each composition has its own
markup and CSS.

| Composition | Structure |
| --- | --- |
| `hero-split` | Identity left, stats right, cards below |
| `poster` | Full-bleed banner, giant centered title |
| `magazine` | Editorial columns, drop cap, narrow sidebar |
| `bento` | Asymmetric tiles of different sizes |
| `terminal` | Shell window with prompt lines |
| `hud` | Framed panels, corner ticks, readouts |
| `timeline` | Vertical rail with numbered nodes |
| `sidebar` | Fixed identity rail plus content |
| `stack` | Oversized numerals, full-width bands |
| `canvas` | Floating cards with depth |
| `cyber-city` | CSS 3D neon skyline, rain and reflections |
| `orbit` | Elliptical orbits, planets, starfield core |
| `glass-depth` | Frosted panels floating in perspective |
| `chrome` | Morphing metallic forms and specular light |
| `island` | Floating low-poly island, water and clouds |

`layout.align` (`left`/`center`), `layout.density` (`compact`/`comfortable`/`airy`) and
`layout.maxWidth` (640–1180 px) tune the same composition without changing it.

GitHub README files cannot receive CSS, so each composition documents a Markdown fallback
(stacked, ordered list, code blocks, …). The palette, badge style, divider and typography weights
are what actually render in a README.

The five 3D compositions are **Pages-only**. GitHub strips `<style>`, transforms and keyframes
from Markdown, so a 3D theme must ship a static PNG/GIF banner for the README and link to the
Pages site for the scene. `templateCompatibility()` encodes this matrix per theme; the Theme
Studio card and public theme page display it. The Pages export remains pure HTML/CSS: no
JavaScript, no canvas and no WebGL.

### Animations — independent motion layer

`animations` is a separate section on purpose: any motion pack can be applied to any palette or
composition. It is pure CSS — no JavaScript, no canvas, no WebGL.

```json
"animations": {
  "preset": "cinematic",
  "entrance": "auto",
  "background": "aurora",
  "effects": ["parallax", "shimmer"],
  "interactions": ["hover-lift"],
  "durationMs": 1200,
  "delayMs": 120,
  "intensity": 70,
  "speed": 0.7,
  "easing": "ease-in-out",
  "repeat": "once",
  "trigger": "load",
  "timeline": [
    { "target": "hero", "animation": "fade-down", "startMs": 0, "durationMs": 700 },
    { "target": "cards", "animation": "stagger-reveal", "startMs": 220, "durationMs": 600 }
  ]
}
```

- **Presets:** `none`, `subtle`, `smooth`, `dynamic`, `cinematic`, `extreme`. A preset fills the
  fields you leave at their defaults; `entrance: "auto"` follows the preset.
- **Entrances:** fade in/up/down, slide left/right, zoom, blur reveal, stagger reveal.
- **Interactions:** hover glow, hover lift, magnetic buttons, scale, animated border, gradient
  shift, floating elements.
- **Effects:** glitch, scanlines, particles, starfield, aurora, neon glow, shimmer, noise,
  parallax, wave, typing, count up, 3D tilt, pointer bloom.
- **Backgrounds:** animated gradient, moving grid, floating orbs, starfield, aurora, matrix rain,
  particles network, liquid.
- **Timeline:** up to 8 entries targeting `hero`, `profile`, `stats`, `cards` or `footer`. A
  timeline entry overrides the entrance for that zone.

**Performance and accessibility.** Every rule animates only `transform`, `opacity` or `filter`.
There is no scroll or pointer listener. `prefers-reduced-motion: reduce` disables all animations,
transitions and fixed backgrounds. `animations.preset: "none"` produces a fully static page. The
builder exposes a cost hint, and heavy effects are opt-in, never a default. `trigger: "scroll"`
uses CSS scroll-driven animations where supported and falls back to playing on load.

The pointer bloom is CSS-only: it reacts to hover inside the hero and does not track pointer
coordinates, which would require JavaScript.

### Typography, components and advanced tokens

These fields are **preview-only** metadata: GitHub does not allow custom CSS or fonts on profiles.
They are preserved in exports, used by the preview, and documented inside ZIP exports.

- `typography.fontFamily`: one of the fonts offered by the builder.
- `components`: geometry for previews and documentation.
- `advanced.cssVariables`: max 20 entries; names must match `--[a-z0-9-]+`, values cannot contain
  `; { } < >`. Used only by the preview.
- `preview.thumbnail` / `preview.banner`: optional https URL or base64 PNG/JPEG/WebP/GIF. ZIP export
  includes a base64 thumbnail under `assets/`.

## Architecture: theme engine vs README generator

A theme is a **presentation layer**, never a source of profile content.

- `ThemeDocument` describes colors, typography, component geometry, banner style, preview-only
  widget defaults and metadata.
- `SkinConfig` (`src/lib/skin/schema.ts`) owns the user's content: identity, bio, socials, about
  text, tech stack, custom sections, widget choices, footer and custom markdown.
- `applyThemeToSkinConfig(config, theme)` (`src/lib/themes/apply.ts`) replaces only the skin theme
  colors, divider, header variant and theme artwork. Everything else is preserved.
- `themeToSkinConfig(theme, profile)` builds a new skin when the user explicitly creates one. Only
  in that case do the theme's widget defaults and footer credit apply.
- The README renderer imports `SkinConfig`; it has no dependency on the theme engine.

This means switching themes on an existing skin never deletes or rewrites profile content. A custom
banner is kept when the incoming theme does not provide its own image.

## Compatibility and migrations

The format is a contract, not an implementation detail. The compatibility policy is enforced by
`src/lib/themes/compat.ts` before Zod validation:

| Input | Behaviour |
| --- | --- |
| Missing `schemaVersion` | Treated as the current version; a warning is returned |
| `1.0.0` | Accepted; `layout` and `animations` receive defaults; warning reports the upgrade |
| `1.x.y` | Accepted; canonicalized to `1.1.0`; unknown fields dropped |
| `1.x` newer than the app | Accepted with a warning, so old clients do not destroy new files |
| `0.x` beta | Migrated from known aliases (`bg`, `textPrimary`, `font`, `radius`, …) |
| `2.x+` | Rejected: unknown semantics are never guessed |

Exports always use the current canonical version. The public JSON Schema is the language-neutral
companion to the Zod schema; changes to one must be reflected in the other and covered by tests.

## Import rules

1. The file is read as text (or `theme.json` is extracted from a ZIP in the browser).
2. JSON is parsed; script content (`<script`, `javascript:`) is rejected.
3. The document is validated against schema 1.x and defaults are filled.
4. Remote imports must use HTTPS; private IP ranges and localhost are blocked after DNS resolution,
   redirects are re-validated (max 3), and the response is limited to 200 KB.
5. A preview is shown; nothing is stored until the user confirms.
6. Imported themes are copied into the user's library. The importer becomes the owner; original
   author and license metadata are preserved in the document.

## Export rules

- **JSON**: the complete document, with `id`, `author` and `schemaVersion` normalized.
- **ZIP**: `theme.json`, `README.md`, `THEME.md` (tokens, composition, motion, README fallback),
  `LICENSE`, a generated
  `assets/banner.svg` (palette gradient), an optional `assets/thumbnail.*` from a data URL, and a
  static `site/` demo (`index.html`, `styles.css`, `theme.json`, `README.md`) plus `.nojekyll`.
  The `site/` folder uses no JavaScript and can be pushed to GitHub Pages as-is.
- **GitHub repository**: creates/updates `README.md` and `theme.json` in a public repository using
  the Contents API. Requires `public_repo`.

## GitHub Pages demo

Each ZIP is self-contained for GitHub Pages. To publish a theme presentation:

1. Create a public repository.
2. Push the contents of `site/` to `gh-pages` (or the default branch).
3. Enable Pages in **Settings → Pages** and select the branch with the `/ (root)` folder.

The page renders the theme composition, palette, typography, animation pack and a demo profile
using only HTML/CSS. It never includes profile data, tokens or scripts. The same document is shown
in the app through the theme page (desktop and mobile widths) so the preview and the export cannot
diverge.

## Theme Mixer

`src/lib/themes/mixer.ts` composes a new theme from a base theme plus a secondary palette, a
component style (glass, neumorphism, brutalist, minimal, outline), a background and a motion pack.
The base keeps its composition and typography. Fusion rules are deterministic and returned as
notes: glass enables shadows, a dark-only background falls back to an equivalent light-safe layer,
neon glow is dropped on light palettes, and `none` motion clears effects, timeline and background.
The result is a normal theme document: it can be saved, exported and mixed again. The full platform frontend has separate hosting
requirements; see [`ARCHITECTURE.md`](./ARCHITECTURE.md).

## Versioning

The theme `version` is semantic. Explicit saves bump the patch version and create a snapshot in
`ThemeVersion`; autosaves update the working document without creating a snapshot. Restoring a
snapshot writes a new version, so history is append-only.
