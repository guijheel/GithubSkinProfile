/**
 * Applies a category identity to a theme document without touching anything the
 * theme owns itself: palette, composition, name and content stay untouched.
 *
 * The function is structural on purpose — it accepts any object carrying the two
 * sections it edits, so it works on built-in themes as well as on user themes
 * parsed from JSON.
 */

import { identityFor, type CategoryIdentity } from "@/lib/themes/identity";
import { FONTS } from "@/lib/themes/typography";

type TypographySection = {
  fontFamily?: string;
  headingWeight?: number;
  bodyWeight?: number;
  headingSize?: number;
  bodySize?: number;
  letterSpacing?: number;
  lineHeight?: number;
};

type AnimationsSection = {
  preset?: string;
  effects?: string[];
  background?: string;
  durationMs?: number;
  intensity?: number;
  interactions?: string[];
};

export type IdentityTarget = {
  typography?: TypographySection;
  animations?: AnimationsSection;
};

export type IdentityOptions = {
  /** Keep the theme's own font and motion when it already declares them. */
  respectExisting?: boolean;
};

/**
 * Single-family themes only carry `fontFamily`, so the identity contributes its
 * heading family: it is the one that carries the art direction.
 */
export function identityFontFamily(identity: CategoryIdentity): string {
  const pairing = identity.pairing;
  const map: Record<string, string> = {
    "grotesk-inter": "Space Grotesk",
    "syne-dm": "Syne",
    "playfair-manrope": "Playfair Display",
    "cormorant-lato": "Cormorant Garamond",
    "sora-plex": "Sora",
    "outfit-spacemono": "Outfit",
    "unbounded-inter": "Unbounded",
    "dmserif-dmsans": "DM Serif Display",
    "rajdhani-exo": "Rajdhani",
    "geist-mono": "Geist",
    "bricolage-inter": "Bricolage Grotesque",
    "baskerville-source": "Libre Baskerville",
  };
  const family = map[pairing] ?? "Inter";
  return FONTS[family] ? family : "Inter";
}

export function applyIdentity<T extends IdentityTarget>(
  theme: T,
  category: string,
  options: IdentityOptions = {},
): T {
  const identity = identityFor(category);
  const respect = options.respectExisting ?? false;

  const typography: TypographySection = { ...(theme.typography ?? {}) };
  if (!respect || !typography.fontFamily) {
    typography.fontFamily = identityFontFamily(identity);
  }

  const animations: AnimationsSection = { ...(theme.animations ?? {}) };
  if (!respect || !animations.preset) {
    animations.preset = identity.motion;
  }
  if (!respect || !animations.effects || animations.effects.length === 0) {
    animations.effects = [...identity.effects];
  }
  if (!respect || !animations.background || animations.background === "none") {
    animations.background = identity.background;
  }
  if (animations.durationMs === undefined) animations.durationMs = identity.durationMs;
  if (animations.intensity === undefined) animations.intensity = identity.intensity;
  if (!animations.interactions || animations.interactions.length === 0) {
    animations.interactions = [...identity.interactions];
  }

  return { ...theme, typography, animations };
}
