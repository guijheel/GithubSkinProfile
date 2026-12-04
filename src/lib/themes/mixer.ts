import {
  ANIMATION_BACKGROUNDS,
  ANIMATION_PRESETS,
  type AnimationBackground,
  type AnimationPresetId,
} from "@/lib/themes/catalog";
import {
  isLightTheme,
  parseThemeDocument,
  relativeLuminance,
  type ThemeAnimations,
  type ThemeColors,
  type ThemeComponents,
  type ThemeDocument,
} from "@/lib/themes/schema";

/**
 * Theme Mixer: combine a base theme with a secondary palette, a component
 * style, a background and a motion pack. Fusion rules are deterministic and
 * reported as notes, so the result is reproducible and explainable.
 */

type PaletteSeed = {
  bg: string;
  surface: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  primary: string;
  secondary: string;
  accent: string;
  button?: string;
  buttonText?: string;
  gradientFrom?: string;
  gradientTo?: string;
};

function buildPalette(seed: PaletteSeed): ThemeColors {
  const button = seed.button ?? seed.primary;
  return {
    background: seed.bg,
    surface: seed.surface,
    card: seed.card,
    primary: seed.primary,
    secondary: seed.secondary,
    accent: seed.accent,
    text: seed.text,
    muted: seed.muted,
    border: seed.border,
    link: seed.accent,
    button,
    buttonText:
      seed.buttonText ?? (relativeLuminance(button) > 0.55 ? "#0A0A0A" : "#FFFFFF"),
    badge: seed.primary,
    gradientFrom: seed.gradientFrom ?? seed.primary,
    gradientTo: seed.gradientTo ?? seed.secondary,
  };
}

export type MixPalette = {
  id: string;
  label: string;
  description: string;
  tone: "dark" | "light";
  colors: ThemeColors;
};

export const MIX_PALETTES: MixPalette[] = [
  {
    id: "native",
    label: "Keep the base palette",
    description: "No secondary palette.",
    tone: "dark",
    colors: buildPalette({
      bg: "#09090B", surface: "#121216", card: "#18181B",
      text: "#FAFAFA", muted: "#A1A1AA", border: "#27272A",
      primary: "#8B5CF6", secondary: "#6366F1", accent: "#C084FC",
    }),
  },
  {
    id: "cyber",
    label: "Cyber",
    description: "Acid yellow, cyan and black.",
    tone: "dark",
    colors: buildPalette({
      bg: "#07070A", surface: "#101014", card: "#16161C",
      text: "#F4F4F5", muted: "#9CA3AF", border: "#3F3F46",
      primary: "#FACC15", secondary: "#22D3EE", accent: "#FDE047",
    }),
  },
  {
    id: "aurora",
    label: "Aurora",
    description: "Teal and violet over midnight.",
    tone: "dark",
    colors: buildPalette({
      bg: "#06121A", surface: "#0B1B26", card: "#0F2430",
      text: "#ECFEFF", muted: "#94A3B8", border: "#16394A",
      primary: "#2DD4BF", secondary: "#818CF8", accent: "#A78BFA",
    }),
  },
  {
    id: "mono",
    label: "Monochrome",
    description: "Graphite, steel and pure light.",
    tone: "dark",
    colors: buildPalette({
      bg: "#0A0A0A", surface: "#141414", card: "#1A1A1A",
      text: "#F5F5F5", muted: "#8C8C8C", border: "#2E2E2E",
      primary: "#E5E5E5", secondary: "#A3A3A3", accent: "#FAFAFA",
    }),
  },
  {
    id: "luxury",
    label: "Champagne",
    description: "Black with gold hairlines.",
    tone: "dark",
    colors: buildPalette({
      bg: "#080808", surface: "#101010", card: "#141414",
      text: "#F5F0E6", muted: "#A8A29A", border: "#2A2620",
      primary: "#D4B46A", secondary: "#8A7443", accent: "#E8D5A3",
    }),
  },
  {
    id: "ocean",
    label: "Ocean",
    description: "Abyssal blue with bioluminescent cyan.",
    tone: "dark",
    colors: buildPalette({
      bg: "#071A2B", surface: "#0A2237", card: "#0C2A43",
      text: "#F0F9FF", muted: "#7DD3FC", border: "#164E63",
      primary: "#0EA5E9", secondary: "#38BDF8", accent: "#67E8F9",
      gradientTo: "#164E63",
    }),
  },
  {
    id: "sunset",
    label: "Sunset",
    description: "Coral to amber on plum.",
    tone: "dark",
    colors: buildPalette({
      bg: "#1B0B1E", surface: "#26102A", card: "#311438",
      text: "#FFF7ED", muted: "#FDBA74", border: "#4C1D3D",
      primary: "#FB7185", secondary: "#F59E0B", accent: "#FDBA74",
    }),
  },
  {
    id: "forest",
    label: "Forest",
    description: "Moss, lime and morning light.",
    tone: "dark",
    colors: buildPalette({
      bg: "#07130D", surface: "#0C1D13", card: "#10261A",
      text: "#F0FDF4", muted: "#A7C7A9", border: "#1F3D2A",
      primary: "#4ADE80", secondary: "#A3E635", accent: "#86EFAC",
    }),
  },
  {
    id: "ice",
    label: "Ice",
    description: "Cool whites and sky blue, built for light themes.",
    tone: "light",
    colors: buildPalette({
      bg: "#F8FAFC", surface: "#F1F5F9", card: "#FFFFFF",
      text: "#0F172A", muted: "#64748B", border: "#E2E8F0",
      primary: "#0284C7", secondary: "#38BDF8", accent: "#0EA5E9",
    }),
  },
  {
    id: "paper",
    label: "Paper",
    description: "Warm off-white with ink and rust.",
    tone: "light",
    colors: buildPalette({
      bg: "#FBF7F0", surface: "#F4EDE1", card: "#FFFDF8",
      text: "#1C1917", muted: "#57534E", border: "#E0D6C6",
      primary: "#9A3412", secondary: "#1C1917", accent: "#B45309",
    }),
  },
];

export type MixComponentStyle = {
  id: string;
  label: string;
  description: string;
  components: Partial<ThemeComponents>;
  /** Extra rules applied after the style, so conflicts always resolve the same way. */
  rules?: Partial<ThemeComponents>;
};

export const MIX_COMPONENT_STYLES: MixComponentStyle[] = [
  {
    id: "native",
    label: "Keep the base style",
    description: "No component override.",
    components: {},
  },
  {
    id: "glass",
    label: "Glassmorphism",
    description: "Translucent cards with blur and a light border.",
    components: { cards: "glass", shadows: true, borders: true, borderWidth: 1, borderRadius: 20 },
  },
  {
    id: "neumorph",
    label: "Neumorphism",
    description: "Soft extruded surfaces, no visible border.",
    components: { cards: "elevated", shadows: true, borders: false, borderRadius: 24, divider: "none" },
  },
  {
    id: "brutalist",
    label: "Brutalist",
    description: "Thick borders, square corners, no shadows.",
    components: {
      borderRadius: 0, borderWidth: 3, borders: true, shadows: false,
      divider: "line", cards: "flat", buttons: "solid", badges: "flat-square",
    },
  },
  {
    id: "minimal",
    label: "Minimal",
    description: "Flat cards, hairline dividers, no decoration.",
    components: { cards: "flat", shadows: false, borders: true, borderWidth: 1, borderRadius: 6, divider: "line" },
  },
  {
    id: "outline",
    label: "Outline",
    description: "Ghost buttons and visible card outlines.",
    components: { cards: "flat", buttons: "outline", borders: true, borderWidth: 1, shadows: false },
  },
];

export type MixBackground = {
  id: AnimationBackground;
  label: string;
  description: string;
  /** Backgrounds that assume a dark canvas. */
  prefersDark?: boolean;
};

export const MIX_BACKGROUNDS: MixBackground[] = ANIMATION_BACKGROUNDS.map((background) => ({
  id: background.id as AnimationBackground,
  label: background.label,
  description: background.description,
  prefersDark: ["starfield", "aurora", "matrix-rain"].includes(background.id),
}));

export type MixMotionPack = {
  id: AnimationPresetId;
  label: string;
  description: string;
};

export const MIX_MOTION_PACKS: MixMotionPack[] = ANIMATION_PRESETS.map((preset) => ({
  id: preset.id,
  label: preset.label,
  description: preset.description,
}));

export type MixSelection = {
  base: ThemeDocument;
  paletteId?: string;
  styleId?: string;
  backgroundId?: AnimationBackground;
  motionId?: AnimationPresetId;
  name?: string;
};

export type MixResult = {
  theme: ThemeDocument;
  notes: string[];
};

const DARK_SAFE_BACKGROUNDS: Record<string, AnimationBackground> = {
  starfield: "animated-gradient",
  aurora: "floating-orbs",
  "matrix-rain": "moving-grid",
};

/**
 * Merges the selected layers into a new theme document. Nothing is mutated:
 * the base theme stays untouched and the result always parses.
 */
export function mixTheme(selection: MixSelection): MixResult {
  const notes: string[] = [];
  const base = selection.base;
  const palette = MIX_PALETTES.find((entry) => entry.id === selection.paletteId);
  const style = MIX_COMPONENT_STYLES.find((entry) => entry.id === selection.styleId);
  const motion = ANIMATION_PRESETS.find((entry) => entry.id === selection.motionId);

  let colors = base.colors;
  if (palette && palette.id !== "native") {
    colors = palette.colors;
    notes.push(`Palette “${palette.label}” replaces all 15 color tokens.`);
  }

  const components: ThemeComponents = {
    ...base.components,
    ...(style?.components ?? {}),
    ...(style?.rules ?? {}),
  };

  if (style && style.id !== "native") {
    notes.push(`Component style “${style.label}” applied.`);
    if (components.cards === "glass" && !components.shadows) {
      notes.push("Glass needs depth: shadows were enabled.");
    }
  }

  let animations: ThemeAnimations = { ...base.animations };

  if (motion) {
    if (motion.id === "none") {
      animations = {
        ...animations,
        preset: "none",
        effects: [],
        interactions: [],
        background: "none",
        timeline: [],
        // 100ms is the schema floor; the preset itself is what disables motion.
        durationMs: 100,
        delayMs: 0,
        intensity: 0,
      };
      notes.push("Motion pack “None” disables every animation and background.");
    } else {
      animations = {
        ...animations,
        preset: motion.id,
        entrance: "auto",
        effects: [...motion.effects],
        interactions: animations.interactions.slice(0, 4),
        background: animations.background === "none" ? motion.background : animations.background,
        durationMs: motion.durationMs,
        delayMs: motion.delayMs,
        intensity: motion.intensity,
        speed: motion.speed,
        easing: motion.easing,
        repeat: motion.repeat,
      };
      notes.push(`Motion pack “${motion.label}” applied.`);
    }
  }

  const requestedBackground = selection.backgroundId;
  if (requestedBackground) {
    if (motion?.id === "none") {
      notes.push("Background ignored because motion is disabled.");
    } else if (requestedBackground !== "none") {
      const light = relativeLuminance(colors.background) > 0.45;
      const needsDark = ["starfield", "aurora", "matrix-rain"].includes(requestedBackground);
      if (light && needsDark) {
        const fallback = DARK_SAFE_BACKGROUNDS[requestedBackground] ?? "animated-gradient";
        animations = { ...animations, background: fallback };
        notes.push(
          `“${requestedBackground}” assumes a dark canvas; used “${fallback}” to keep the light palette readable.`,
        );
      } else {
        animations = { ...animations, background: requestedBackground };
        notes.push(`Background “${requestedBackground}” enabled.`);
      }
    } else {
      animations = { ...animations, background: "none" };
      notes.push("Background layer removed.");
    }
  }

  animations = {
    ...animations,
    effects: Array.from(new Set(animations.effects)).slice(0, 6),
    interactions: Array.from(new Set(animations.interactions)).slice(0, 5),
  };

  if (isLightTheme({ ...base, colors }) && animations.effects.includes("neon-glow")) {
    animations = {
      ...animations,
      effects: animations.effects.filter((effect) => effect !== "neon-glow"),
    };
    notes.push("Neon glow removed: it is unreadable on a light background.");
  }

  const suffixParts = [palette?.id !== "native" ? palette?.label : null, style?.id !== "native" ? style?.label : null].filter(
    Boolean,
  );

  const candidate = {
    ...base,
    id: undefined,
    name:
      selection.name?.trim() ||
      `${base.name}${suffixParts.length ? ` × ${suffixParts.join(" + ")}` : ""}`,
    description: `A mix of ${base.name}${palette ? ` with the ${palette.label} palette` : ""}${
      style ? ` and ${style.label} components` : ""
    }.`,
    version: "1.0.0",
    colors,
    components,
    animations,
  };

  const parsed = parseThemeDocument(candidate);
  if (!parsed.ok) {
    return {
      theme: base,
      notes: [...notes, `The mix could not be validated (${parsed.error}); the base theme was kept.`],
    };
  }

  return { theme: parsed.theme, notes };
}

/** Deterministic-enough seed for the “Surprise me” button. */
export function randomMixIds(random: () => number = Math.random) {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)] as T;
  return {
    paletteId: pick(MIX_PALETTES).id,
    styleId: pick(MIX_COMPONENT_STYLES).id,
    backgroundId: pick(MIX_BACKGROUNDS).id,
    motionId: pick(MIX_MOTION_PACKS).id,
  };
}
