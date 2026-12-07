/**
 * Category design identities.
 *
 * The 101 built-in themes are generated in families, so their direction art is
 * expressed per category instead of per theme. Every id below is taken from the
 * existing catalogues (compositions, animation presets, effects, backgrounds),
 * so applying an identity can never introduce an unknown value.
 *
 * Typography references pairings from `typography.ts`; palettes and
 * compositions stay owned by each theme and are never overwritten here.
 */

export type MotionLevel = "subtle" | "smooth";

export type CategoryIdentity = {
  category: string;
  /** Typography pairing id, see TYPOGRAPHY_PAIRINGS. */
  pairing: string;
  motion: MotionLevel;
  durationMs: number;
  intensity: number;
  background: string;
  effects: string[];
  interactions: string[];
  /** One line of art direction, shown in the theme sheet. */
  direction: string;
};

/** Conservative ids: only values already present in the animation catalogues. */
const HOVER = ["hover-lift"];
const GLOW = ["hover-glow"];
const SCALE = ["scale-on-hover"];

export const CATEGORY_IDENTITIES: CategoryIdentity[] = [
  { category: "anime", pairing: "outfit-spacemono", motion: "smooth", durationMs: 600, intensity: 40, background: "none", effects: ["shimmer"], interactions: HOVER, direction: "Pétales, pastels doux, cartes très arrondies." },
  { category: "creative", pairing: "syne-dm", motion: "smooth", durationMs: 700, intensity: 45, background: "none", effects: ["gradient-shift"], interactions: HOVER, direction: "Compositions éditoriales, display expressive, formes franches." },
  { category: "cyberpunk", pairing: "rajdhani-exo", motion: "smooth", durationMs: 320, intensity: 70, background: "none", effects: ["glitch", "scanlines"], interactions: GLOW, direction: "Néons maîtrisés, grille, contrastes durs, glitch localisé au hero." },
  { category: "dark", pairing: "geist-mono", motion: "subtle", durationMs: 450, intensity: 30, background: "none", effects: [], interactions: HOVER, direction: "Surfaces profondes, bordures fines, hiérarchie par la lumière." },
  { category: "gaming", pairing: "rajdhani-exo", motion: "smooth", durationMs: 380, intensity: 60, background: "none", effects: ["neon-glow"], interactions: SCALE, direction: "Badges, angles, accents lumineux, feedback immédiat." },
  { category: "glassmorphism", pairing: "outfit-spacemono", motion: "smooth", durationMs: 650, intensity: 35, background: "none", effects: ["shimmer"], interactions: GLOW, direction: "Transparence, flou maîtrisé, bordures lumineuses, profondeur." },
  { category: "gradient", pairing: "bricolage-inter", motion: "smooth", durationMs: 700, intensity: 40, background: "none", effects: ["gradient-shift"], interactions: HOVER, direction: "Dégradés progressifs, surfaces colorées, contraste vérifié." },
  { category: "light", pairing: "playfair-manrope", motion: "subtle", durationMs: 500, intensity: 25, background: "none", effects: [], interactions: HOVER, direction: "Papier, encre, ombres douces, respiration généreuse." },
  { category: "minimalist", pairing: "geist-mono", motion: "subtle", durationMs: 450, intensity: 20, background: "none", effects: [], interactions: HOVER, direction: "Typographie prioritaire, espaces larges, zéro décoration." },
  { category: "monochrome", pairing: "grotesk-inter", motion: "subtle", durationMs: 400, intensity: 20, background: "none", effects: [], interactions: HOVER, direction: "Une seule teinte, contrastes stricts, aucun accent gratuit." },
  { category: "nature", pairing: "bricolage-inter", motion: "smooth", durationMs: 750, intensity: 30, background: "none", effects: ["floating-elements"], interactions: HOVER, direction: "Dégradés organiques, rythme lent, formes douces." },
  { category: "neon", pairing: "sora-plex", motion: "smooth", durationMs: 400, intensity: 65, background: "none", effects: ["neon-glow"], interactions: GLOW, direction: "Accents saturés, halo contrôlé, fond neutre pour la lisibilité." },
  { category: "ocean", pairing: "bricolage-inter", motion: "smooth", durationMs: 700, intensity: 35, background: "none", effects: ["wave"], interactions: HOVER, direction: "Bleus profonds, vagues lentes, surfaces translucides." },
  { category: "professional", pairing: "geist-mono", motion: "subtle", durationMs: 400, intensity: 20, background: "none", effects: [], interactions: HOVER, direction: "Lisibilité recruteur, structure rigoureuse, animations discrètes." },
  { category: "retro", pairing: "outfit-spacemono", motion: "subtle", durationMs: 500, intensity: 40, background: "none", effects: ["scanlines", "noise"], interactions: HOVER, direction: "Palette chaude, grain, scanlines, typographie monospace." },
  { category: "space", pairing: "sora-plex", motion: "smooth", durationMs: 900, intensity: 45, background: "starfield", effects: ["floating-elements"], interactions: HOVER, direction: "Profondeur cosmique, orbites, mouvement lent et immersif." },
  { category: "terminal", pairing: "sora-plex", motion: "subtle", durationMs: 300, intensity: 30, background: "none", effects: ["scanlines"], interactions: HOVER, direction: "Console, monospace, curseur, effets CRT sobres." },
];

const BY_CATEGORY = new Map(CATEGORY_IDENTITIES.map((identity) => [identity.category, identity]));

/** Unknown categories get the neutral identity rather than being left unstyled. */
export const NEUTRAL_IDENTITY: CategoryIdentity = {
  category: "uncategorized",
  pairing: "grotesk-inter",
  motion: "subtle",
  durationMs: 500,
  intensity: 25,
  background: "none",
  effects: [],
  interactions: HOVER,
  direction: "Neutre : le thème conserve sa propre direction artistique.",
};

export function identityFor(category: string): CategoryIdentity {
  return BY_CATEGORY.get(category) ?? NEUTRAL_IDENTITY;
}

export function missingCategories(known: string[]): string[] {
  return known.filter((category) => !BY_CATEGORY.has(category));
}
