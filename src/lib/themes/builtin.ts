import { applyIdentity } from "@/lib/themes/apply-identity";
import { THREE_D_THEME_SEEDS } from "@/lib/themes/three-d";
import {
  parseThemeDocument,
  relativeLuminance,
  type ThemeAdvanced,
  type ThemeAnimations,
  type ThemeBanner,
  type ThemeCategoryId,
  type ThemeColors,
  type ThemeComponents,
  type ThemeDocument,
  type ThemeLayout,
  type ThemeTypography,
  type ThemeWidgets,
} from "@/lib/themes/schema";

type ThemeSeed = {
  slug: string;
  createdAt: string;
  name: string;
  description: string;
  category: ThemeCategoryId;
  tags: string[];
  colors: ThemeColors;
  typography?: Partial<ThemeTypography>;
  components?: Partial<ThemeComponents>;
  banner?: Partial<ThemeBanner>;
  widgets?: Partial<ThemeWidgets>;
  advanced?: Partial<ThemeAdvanced>;
  layout?: Partial<ThemeLayout>;
  animations?: Partial<ThemeAnimations>;
};

export type BuiltinTheme = {
  slug: string;
  createdAt: string;
  author: string;
  version: string;
  theme: ThemeDocument;
};

type PaletteInput = {
  bg: string;
  surface: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  primary: string;
  secondary: string;
  accent: string;
  link?: string;
  badge?: string;
  button?: string;
  buttonText?: string;
  gradientFrom?: string;
  gradientTo?: string;
};

/**
 * Compact palette builder. Nine colors define the identity; the remaining
 * tokens derive from them so 40+ themes stay consistent without 15 lines each.
 */
function palette(input: PaletteInput): ThemeColors {
  const button = input.button ?? input.primary;
  return {
    background: input.bg,
    surface: input.surface,
    card: input.card,
    primary: input.primary,
    secondary: input.secondary,
    accent: input.accent,
    text: input.text,
    muted: input.muted,
    border: input.border,
    link: input.link ?? input.accent,
    button,
    buttonText:
      input.buttonText ?? (relativeLuminance(button) > 0.55 ? "#0A0A0A" : "#FFFFFF"),
    badge: input.badge ?? input.primary,
    gradientFrom: input.gradientFrom ?? input.primary,
    gradientTo: input.gradientTo ?? input.secondary,
  };
}

function make(seed: ThemeSeed): BuiltinTheme {
  const parsed = parseThemeDocument({
    schemaVersion: "1.1.0",
    id: seed.slug,
    name: seed.name,
    description: seed.description,
    author: "GitHub Skin Studio",
    version: "1.0.0",
    category: seed.category,
    tags: seed.tags,
    license: "MIT",
    colors: seed.colors,
    layout: seed.layout,
    animations: seed.animations,
    typography: seed.typography,
    components: seed.components,
    banner: seed.banner,
    widgets: seed.widgets,
    advanced: seed.advanced,
  });

  if (!parsed.ok) {
    throw new Error(`Invalid built-in theme ${seed.slug}: ${parsed.error}`);
  }

  return {
    slug: seed.slug,
    createdAt: seed.createdAt,
    author: "GitHub Skin Studio",
    version: "1.0.0",
    theme: parsed.theme,
  };
}

const CORE_BUILTIN_THEMES: BuiltinTheme[] = [
  /* ---------------------------------------------------------------------- */
  /* Dark & signature                                                        */
  /* ---------------------------------------------------------------------- */
  make({
    slug: "midnight-purple",
    createdAt: "2025-11-02T10:00:00.000Z",
    name: "Midnight Purple",
    description: "The signature Skin Studio look — deep violet gradients on near-black.",
    category: "dark",
    tags: ["dark", "purple", "premium"],
    colors: palette({
      bg: "#09090B", surface: "#121216", card: "#18181B",
      text: "#FAFAFA", muted: "#A1A1AA", border: "#27272A",
      primary: "#8B5CF6", secondary: "#6366F1", accent: "#C084FC",
    }),
    layout: { composition: "hero-split", density: "comfortable" },
    animations: { preset: "smooth", interactions: ["hover-lift", "hover-glow"] },
  }),
  make({
    slug: "aurora-dark",
    createdAt: "2025-11-05T09:30:00.000Z",
    name: "Aurora Dark",
    description: "Polar teal and violet light over a midnight blue base.",
    category: "dark",
    tags: ["dark", "teal", "aurora"],
    colors: palette({
      bg: "#06121A", surface: "#0B1B26", card: "#0F2430",
      text: "#ECFEFF", muted: "#94A3B8", border: "#16394A",
      primary: "#2DD4BF", secondary: "#818CF8", accent: "#A78BFA",
      button: "#0D9488", gradientTo: "#6366F1",
    }),
    layout: { composition: "canvas", density: "airy" },
    animations: {
      preset: "cinematic",
      background: "aurora",
      effects: ["aurora", "shimmer"],
      trigger: "scroll",
    },
    components: { divider: "gradient", borderRadius: 14 },
    banner: { variant: "waving" },
  }),
  make({
    slug: "github-dark",
    createdAt: "2025-11-18T08:15:00.000Z",
    name: "GitHub Dark",
    description: "The familiar GitHub Dark canvas: anthracite surfaces, blue links, green accents.",
    category: "dark",
    tags: ["dark", "github", "developer"],
    colors: palette({
      bg: "#0D1117", surface: "#161B22", card: "#1C2128",
      text: "#E6EDF3", muted: "#8B949E", border: "#30363D",
      primary: "#2F81F7", secondary: "#3FB950", accent: "#58A6FF",
      link: "#2F81F7", button: "#238636",
    }),
    typography: { fontFamily: "system-ui", headingWeight: 600, headingSize: 28 },
    components: { divider: "line", borderRadius: 6, shadows: false, badges: "flat-square" },
    banner: { variant: "minimal" },
    layout: { composition: "hero-split", density: "compact" },
    animations: { preset: "subtle", interactions: ["scale-on-hover"] },
  }),

  /* ---------------------------------------------------------------------- */
  /* Light & editorial                                                       */
  /* ---------------------------------------------------------------------- */
  make({
    slug: "paper-light",
    createdAt: "2025-10-21T14:10:00.000Z",
    name: "Paper Light",
    description: "Warm off-white paper with ink-black type and indigo accents.",
    category: "light",
    tags: ["light", "paper", "editorial"],
    colors: palette({
      bg: "#FAFAF9", surface: "#F4F4F2", card: "#FFFFFF",
      text: "#18181B", muted: "#57534E", border: "#E4E4E0",
      primary: "#4F46E5", secondary: "#0F172A", accent: "#6366F1",
      buttonText: "#FFFFFF",
    }),
    typography: { fontFamily: "Georgia", headingWeight: 700, headingSize: 34 },
    components: { divider: "line", shadows: false, cards: "flat" },
    banner: { variant: "minimal" },
    layout: { composition: "magazine", density: "airy" },
    animations: { preset: "none" },
  }),
  make({
    slug: "snow-light",
    createdAt: "2025-10-17T11:00:00.000Z",
    name: "Snow Light",
    description: "Crisp cool whites with sky-blue highlights for clean documentation.",
    category: "light",
    tags: ["light", "blue", "clean"],
    colors: palette({
      bg: "#F8FAFC", surface: "#F1F5F9", card: "#FFFFFF",
      text: "#0F172A", muted: "#64748B", border: "#E2E8F0",
      primary: "#0284C7", secondary: "#38BDF8", accent: "#0EA5E9",
    }),
    components: { divider: "line", badges: "flat" },
    banner: { variant: "waving" },
    layout: { composition: "hero-split" },
    animations: { preset: "subtle" },
  }),
  make({
    slug: "apple-minimal",
    createdAt: "2025-12-01T09:00:00.000Z",
    name: "Apple Minimal",
    description: "Off-white and graphite, huge margins and nothing competing for attention.",
    category: "minimalist",
    tags: ["minimal", "apple", "premium", "light"],
    colors: palette({
      bg: "#F5F5F7", surface: "#FFFFFF", card: "#FFFFFF",
      text: "#1D1D1F", muted: "#6E6E73", border: "#E8E8ED",
      primary: "#0071E3", secondary: "#1D1D1F", accent: "#0077ED",
    }),
    typography: { fontFamily: "system-ui", headingWeight: 600, headingSize: 40, letterSpacing: -1, lineHeight: 1.5 },
    components: { borderRadius: 18, divider: "none", shadows: false, cards: "elevated", badges: "flat" },
    banner: { variant: "minimal" },
    layout: { composition: "poster", density: "airy", align: "center", maxWidth: 980 },
    animations: { preset: "subtle", entrance: "fade-in", durationMs: 600 },
  }),
  make({
    slug: "minimal-ink",
    createdAt: "2025-10-11T08:20:00.000Z",
    name: "Minimal Ink",
    description: "Black, white and nothing else. Typography does the work.",
    category: "minimalist",
    tags: ["minimal", "monochrome", "clean"],
    colors: palette({
      bg: "#FFFFFF", surface: "#F5F5F5", card: "#FFFFFF",
      text: "#0A0A0A", muted: "#6B7280", border: "#E5E5E5",
      primary: "#111111", secondary: "#404040", accent: "#000000",
    }),
    typography: { fontFamily: "Inter", headingSize: 36, letterSpacing: -0.5 },
    components: { divider: "line", shadows: false, badges: "flat", cards: "flat" },
    banner: { variant: "minimal" },
    layout: { composition: "poster", density: "airy", align: "center" },
    animations: { preset: "none" },
  }),
  make({
    slug: "swiss-design",
    createdAt: "2025-12-02T10:30:00.000Z",
    name: "Swiss Design",
    description: "Editorial grid, brutal type scale, black-white-red discipline.",
    category: "minimalist",
    tags: ["swiss", "grid", "editorial", "red"],
    colors: palette({
      bg: "#FFFFFF", surface: "#F2F2F2", card: "#FFFFFF",
      text: "#0A0A0A", muted: "#525252", border: "#D4D4D4",
      primary: "#E11D48", secondary: "#0A0A0A", accent: "#E11D48",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 800, headingSize: 44, letterSpacing: -1, lineHeight: 1.4 },
    components: { borderRadius: 0, divider: "line", shadows: false, borders: true, borderWidth: 2, cards: "flat", badges: "flat-square" },
    banner: { variant: "minimal" },
    layout: { composition: "magazine", density: "compact", maxWidth: 1000 },
    animations: { preset: "none" },
  }),
  make({
    slug: "luxury-black",
    createdAt: "2025-11-29T19:20:00.000Z",
    name: "Luxury Black",
    description: "Deep black, champagne gold hairlines and slow, discreet motion.",
    category: "minimalist",
    tags: ["luxury", "gold", "black", "premium"],
    colors: palette({
      bg: "#080808", surface: "#101010", card: "#141414",
      text: "#F5F0E6", muted: "#A8A29A", border: "#2A2620",
      primary: "#D4B46A", secondary: "#8A7443", accent: "#E8D5A3",
      button: "#D4B46A", buttonText: "#0A0A0A",
    }),
    typography: { fontFamily: "Georgia", headingWeight: 400, headingSize: 38, letterSpacing: 1.2, lineHeight: 1.7 },
    components: { borderRadius: 2, divider: "line", shadows: false, borderWidth: 1, badges: "flat-square", buttons: "outline" },
    banner: { variant: "minimal" },
    layout: { composition: "stack", density: "airy", maxWidth: 900 },
    animations: { preset: "subtle", entrance: "fade-in", durationMs: 900 },
  }),
  make({
    slug: "editorial-portfolio",
    createdAt: "2025-11-26T13:40:00.000Z",
    name: "Editorial Portfolio",
    description: "Magazine columns, monumental titles and a serif that takes space.",
    category: "creative",
    tags: ["editorial", "portfolio", "serif"],
    colors: palette({
      bg: "#FBF7F0", surface: "#F4EDE1", card: "#FFFDF8",
      text: "#1C1917", muted: "#57534E", border: "#E0D6C6",
      primary: "#9A3412", secondary: "#1C1917", accent: "#B45309",
    }),
    typography: { fontFamily: "Georgia", headingWeight: 700, headingSize: 48, letterSpacing: -1, lineHeight: 1.75 },
    components: { borderRadius: 0, divider: "line", shadows: false, cards: "flat", badges: "flat" },
    banner: { variant: "minimal" },
    layout: { composition: "magazine", density: "airy", maxWidth: 1040 },
    animations: { preset: "smooth", entrance: "fade-up" },
  }),

  /* ---------------------------------------------------------------------- */
  /* Cyberpunk & futuristic                                                  */
  /* ---------------------------------------------------------------------- */
  make({
    slug: "cyberpunk-neon",
    createdAt: "2025-09-28T22:45:00.000Z",
    name: "Cyberpunk Neon",
    description: "Electric pink and cyan signage on a rain-soaked violet night, with a CSS 3D skyline on Pages.",
    category: "cyberpunk",
    tags: ["cyberpunk", "neon", "pink", "3d"],
    colors: palette({
      bg: "#12071B", surface: "#1C0B29", card: "#250F36",
      text: "#FDE68A", muted: "#C4B5FD", border: "#4C1D95",
      primary: "#EC4899", secondary: "#22D3EE", accent: "#F0ABFC",
      button: "#DB2777", buttonText: "#FFFFFF", link: "#67E8F9",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 800 },
    components: { divider: "gradient", borderRadius: 4, badges: "flat-square" },
    banner: { variant: "gradient" },
    layout: { composition: "cyber-city" },
    animations: {
      preset: "cinematic",
      entrance: "blur-reveal",
      background: "moving-grid",
      effects: ["neon-glow", "scanlines", "particles", "tilt-3d"],
      interactions: ["hover-glow", "border-animation"],
      trigger: "scroll",
    },
  }),
  make({
    slug: "cyberpunk-glitch",
    createdAt: "2025-12-03T21:10:00.000Z",
    name: "Cyberpunk 2077",
    description: "Black depth, acid yellow and cyan, glitch headlines and CRT scanlines.",
    category: "cyberpunk",
    tags: ["cyberpunk", "glitch", "yellow", "cyan"],
    colors: palette({
      bg: "#07070A", surface: "#101014", card: "#16161C",
      text: "#F4F4F5", muted: "#9CA3AF", border: "#3F3F46",
      primary: "#FACC15", secondary: "#22D3EE", accent: "#FDE047",
      button: "#FACC15", buttonText: "#09090B",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 900, headingSize: 42, letterSpacing: -1, lineHeight: 1.45 },
    components: { borderRadius: 0, divider: "line", borderWidth: 2, cards: "flat", badges: "flat-square", buttons: "outline" },
    banner: { variant: "gradient" },
    layout: { composition: "hud", density: "compact" },
    animations: {
      preset: "extreme",
      effects: ["glitch", "scanlines", "neon-glow"],
      interactions: ["border-animation"],
      trigger: "load",
    },
  }),
  make({
    slug: "neon-tokyo",
    createdAt: "2025-12-04T18:00:00.000Z",
    name: "Neon Tokyo",
    description: "Rain-soaked signs in electric rose, cyan and violet.",
    category: "neon",
    tags: ["neon", "tokyo", "rain", "pink"],
    colors: palette({
      bg: "#0A0410", surface: "#150A22", card: "#1D0F2E",
      text: "#FFF1F7", muted: "#D8B4FE", border: "#4A1D6E",
      primary: "#F472B6", secondary: "#22D3EE", accent: "#A78BFA",
      button: "#DB2777", buttonText: "#FFFFFF",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 800, headingSize: 46, letterSpacing: -0.8 },
    components: { borderRadius: 6, divider: "gradient", cards: "glass", badges: "plastic" },
    banner: { variant: "gradient" },
    layout: { composition: "poster", align: "center", maxWidth: 920 },
    animations: { preset: "cinematic", effects: ["shimmer", "particles"], background: "floating-orbs" },
  }),
  make({
    slug: "matrix-terminal",
    createdAt: "2025-12-04T18:20:00.000Z",
    name: "Matrix Terminal",
    description: "Phosphor green on black, falling code and a blinking caret.",
    category: "terminal",
    tags: ["matrix", "terminal", "green", "code"],
    colors: palette({
      bg: "#000000", surface: "#051005", card: "#081808",
      text: "#B9FFC2", muted: "#4E9E5C", border: "#14361A",
      primary: "#22C55E", secondary: "#4ADE80", accent: "#86EFAC",
      button: "#16A34A", buttonText: "#00140A",
    }),
    typography: { fontFamily: "JetBrains Mono", headingWeight: 700, headingSize: 34, lineHeight: 1.7 },
    components: { borderRadius: 0, divider: "none", shadows: false, gradients: false, badges: "flat-square" },
    banner: { variant: "typing" },
    layout: { composition: "terminal", density: "compact" },
    animations: { preset: "dynamic", background: "matrix-rain", effects: ["typing", "scanlines"], entrance: "none" },
  }),
  make({
    slug: "sci-fi-interface",
    createdAt: "2025-12-04T18:40:00.000Z",
    name: "Sci-Fi Interface",
    description: "HUD panels, data readouts and technical transitions.",
    category: "cyberpunk",
    tags: ["hud", "interface", "sci-fi", "data"],
    colors: palette({
      bg: "#030D12", surface: "#06171F", card: "#0A2029",
      text: "#D7FBFF", muted: "#6FB6C4", border: "#12414D",
      primary: "#22D3EE", secondary: "#38BDF8", accent: "#5EEAD4",
      button: "#0891B2", buttonText: "#001318",
    }),
    typography: { fontFamily: "IBM Plex Sans", headingWeight: 600, headingSize: 30 },
    components: { borderRadius: 2, divider: "line", borderWidth: 1, shadows: false, badges: "flat-square", cards: "flat" },
    banner: { variant: "gradient" },
    layout: { composition: "hud", density: "compact", maxWidth: 1000 },
    animations: { preset: "dynamic", effects: ["particles", "scanlines"], interactions: ["hover-glow"] },
  }),
  make({
    slug: "holographic-future",
    createdAt: "2025-12-04T19:00:00.000Z",
    name: "Holographic Future",
    description: "Iridescent gradients, translucent panels and rotating reflections.",
    category: "glassmorphism",
    tags: ["holographic", "iridescent", "glass"],
    colors: palette({
      bg: "#0B0716", surface: "#140E26", card: "#1B1333",
      text: "#F5F3FF", muted: "#C4B5FD", border: "#3B2A63",
      primary: "#C084FC", secondary: "#67E8F9", accent: "#F0ABFC",
      gradientFrom: "#A78BFA", gradientTo: "#22D3EE",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 700, headingSize: 38, letterSpacing: -0.6 },
    components: { borderRadius: 20, divider: "gradient", cards: "glass" },
    banner: { variant: "gradient" },
    layout: { composition: "canvas", density: "airy" },
    animations: { preset: "cinematic", background: "aurora", effects: ["shimmer", "parallax"] },
  }),

  /* ---------------------------------------------------------------------- */
  /* Gaming & entertainment                                                  */
  /* ---------------------------------------------------------------------- */
  make({
    slug: "retro-terminal",
    createdAt: "2025-09-15T09:00:00.000Z",
    name: "Retro Terminal",
    description: "Amber phosphor CRT glow, scanline vibes and a warm archive feel.",
    category: "retro",
    tags: ["retro", "amber", "crt"],
    colors: palette({
      bg: "#1A1206", surface: "#241A0A", card: "#2C200D",
      text: "#FEF3C7", muted: "#D6B370", border: "#4A3613",
      primary: "#F59E0B", secondary: "#FBBF24", accent: "#FDE68A",
      button: "#D97706", buttonText: "#1A1206",
    }),
    typography: { fontFamily: "JetBrains Mono", headingWeight: 700 },
    components: { divider: "line", shadows: false, borderRadius: 2 },
    banner: { variant: "waving" },
    layout: { composition: "terminal" },
    animations: { preset: "smooth", effects: ["scanlines"], entrance: "none" },
  }),
  make({
    slug: "retro-arcade",
    createdAt: "2025-12-04T20:00:00.000Z",
    name: "Retro Arcade",
    description: "8-bit palette, pixel borders, chunky blocks and CRT lines.",
    category: "retro",
    tags: ["arcade", "pixel", "8-bit", "crt"],
    colors: palette({
      bg: "#0B0B1A", surface: "#141433", card: "#1C1C46",
      text: "#FFF7E6", muted: "#A5A5D6", border: "#3A3A78",
      primary: "#F97316", secondary: "#22D3EE", accent: "#FACC15",
      button: "#EA580C", buttonText: "#0B0B1A",
    }),
    typography: { fontFamily: "JetBrains Mono", headingWeight: 800, headingSize: 32, letterSpacing: 0.5 },
    components: { borderRadius: 0, divider: "dots", borderWidth: 2, shadows: false, badges: "flat-square" },
    banner: { variant: "gradient" },
    layout: { composition: "bento", density: "compact" },
    animations: { preset: "dynamic", effects: ["scanlines", "particles"], interactions: ["magnetic-buttons"] },
  }),
  make({
    slug: "rpg-fantasy",
    createdAt: "2025-12-04T20:20:00.000Z",
    name: "RPG Fantasy",
    description: "Deep violet, gold ornament and an inventory-style timeline.",
    category: "gaming",
    tags: ["rpg", "fantasy", "gold", "inventory"],
    colors: palette({
      bg: "#0E0716", surface: "#180D24", card: "#211333",
      text: "#FDF4E3", muted: "#C0A98A", border: "#43285F",
      primary: "#C9A227", secondary: "#A855F7", accent: "#F3D9A4",
      button: "#7C3AED", buttonText: "#FFFFFF",
    }),
    typography: { fontFamily: "Georgia", headingWeight: 700, headingSize: 38, letterSpacing: 0.6 },
    components: { borderRadius: 10, divider: "gradient", cards: "elevated", badges: "plastic" },
    banner: { variant: "waving" },
    layout: { composition: "timeline", density: "comfortable" },
    animations: { preset: "cinematic", effects: ["shimmer"], background: "floating-orbs" },
  }),
  make({
    slug: "space-explorer",
    createdAt: "2025-12-04T20:40:00.000Z",
    name: "Space Explorer",
    description: "Planets on elliptical orbits, a starfield core and a constellation of stats.",
    category: "space",
    tags: ["space", "stars", "parallax", "3d"],
    colors: palette({
      bg: "#03040E", surface: "#080A1C", card: "#0D1029",
      text: "#E6E9FF", muted: "#8C93C7", border: "#1B2050",
      primary: "#6366F1", secondary: "#22D3EE", accent: "#A78BFA",
      button: "#4F46E5", buttonText: "#FFFFFF",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 700, headingSize: 40 },
    components: { borderRadius: 18, divider: "gradient", cards: "glass" },
    banner: { variant: "gradient" },
    layout: { composition: "orbit", density: "airy" },
    animations: {
      preset: "cinematic",
      entrance: "fade-up",
      background: "starfield",
      effects: ["starfield", "parallax", "shimmer"],
      interactions: ["floating-elements", "scale-on-hover"],
      trigger: "scroll",
    },
  }),
  make({
    slug: "esports-arena",
    createdAt: "2025-12-04T21:00:00.000Z",
    name: "Esports Arena",
    description: "Black, red and white with massive type and animated stat cards.",
    category: "gaming",
    tags: ["esports", "red", "stats", "competitive"],
    colors: palette({
      bg: "#08080A", surface: "#101014", card: "#17171C",
      text: "#FAFAFA", muted: "#A1A1AA", border: "#2E2E36",
      primary: "#EF4444", secondary: "#FFFFFF", accent: "#FCA5A5",
      buttonText: "#FFFFFF",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 900, headingSize: 44, letterSpacing: -1 },
    components: { borderRadius: 2, divider: "line", borderWidth: 2, shadows: false, badges: "flat-square" },
    banner: { variant: "gradient" },
    layout: { composition: "hud", density: "compact", maxWidth: 1020 },
    animations: { preset: "dynamic", effects: ["count-up", "neon-glow"], interactions: ["hover-lift"] },
  }),
  make({
    slug: "anime-sakura",
    createdAt: "2025-08-30T12:15:00.000Z",
    name: "Anime Sakura",
    description: "Petal pinks and lavender dusk with soft round cards.",
    category: "anime",
    tags: ["anime", "sakura", "pastel"],
    colors: palette({
      bg: "#1A0F16", surface: "#251522", card: "#301A2D",
      text: "#FFF1F2", muted: "#F9A8D4", border: "#5B2145",
      primary: "#F472B6", secondary: "#C084FC", accent: "#FDA4AF",
      button: "#DB2777", buttonText: "#FFFFFF",
    }),
    typography: { headingWeight: 700, letterSpacing: 0.2 },
    components: { divider: "gradient", borderRadius: 18, badges: "plastic" },
    banner: { variant: "waving" },
    layout: { composition: "poster", align: "center" },
    animations: { preset: "smooth", effects: ["particles"] },
  }),

  /* ---------------------------------------------------------------------- */
  /* Nature, ocean, space                                                    */
  /* ---------------------------------------------------------------------- */
  make({
    slug: "forest-dew",
    createdAt: "2025-08-24T07:50:00.000Z",
    name: "Forest Dew",
    description: "Mossy greens and soft morning light for calm, organic profiles.",
    category: "nature",
    tags: ["nature", "green", "calm"],
    colors: palette({
      bg: "#07130D", surface: "#0C1D13", card: "#10261A",
      text: "#F0FDF4", muted: "#A7C7A9", border: "#1F3D2A",
      primary: "#4ADE80", secondary: "#A3E635", accent: "#86EFAC",
      button: "#16A34A", buttonText: "#04150B",
    }),
    components: { divider: "gradient", borderRadius: 16 },
    banner: { variant: "waving" },
    layout: { composition: "magazine" },
    animations: { preset: "smooth", background: "floating-orbs" },
  }),
  make({
    slug: "desert-mirage",
    createdAt: "2025-12-04T21:20:00.000Z",
    name: "Desert Mirage",
    description: "Sand, clay and warm light with organic, oversized shapes.",
    category: "nature",
    tags: ["desert", "sand", "warm", "organic"],
    colors: palette({
      bg: "#1A1008", surface: "#25180D", card: "#2F2012",
      text: "#FFF8ED", muted: "#D6B088", border: "#4A3220",
      primary: "#F59E0B", secondary: "#EA580C", accent: "#FCD34D",
      button: "#D97706", buttonText: "#1A1008",
    }),
    typography: { fontFamily: "Georgia", headingWeight: 600, headingSize: 40, letterSpacing: -0.4 },
    components: { borderRadius: 28, divider: "none", cards: "flat", badges: "flat" },
    banner: { variant: "minimal" },
    layout: { composition: "stack", density: "airy" },
    animations: { preset: "smooth", effects: ["noise"], entrance: "fade-in" },
  }),
  make({
    slug: "deep-ocean",
    createdAt: "2025-08-12T16:00:00.000Z",
    name: "Deep Ocean",
    description: "Abyssal blues with bioluminescent cyan accents and drifting particles.",
    category: "ocean",
    tags: ["ocean", "blue", "deep", "bubbles"],
    colors: palette({
      bg: "#071A2B", surface: "#0A2237", card: "#0C2A43",
      text: "#F0F9FF", muted: "#7DD3FC", border: "#164E63",
      primary: "#0EA5E9", secondary: "#38BDF8", accent: "#67E8F9",
      button: "#0284C7", buttonText: "#F0F9FF",
      gradientTo: "#164E63",
    }),
    components: { divider: "gradient", borderRadius: 14 },
    banner: { variant: "waving" },
    layout: { composition: "canvas" },
    animations: { preset: "cinematic", effects: ["particles"], background: "liquid" },
  }),
  make({
    slug: "sunset-gradient",
    createdAt: "2025-07-18T19:00:00.000Z",
    name: "Sunset Horizon",
    description: "Coral-to-amber gradients on a plum canvas with a slow parallax sun.",
    category: "gradient",
    tags: ["sunset", "gradient", "warm"],
    colors: palette({
      bg: "#1B0B1E", surface: "#26102A", card: "#311438",
      text: "#FFF7ED", muted: "#FDBA74", border: "#4C1D3D",
      primary: "#FB7185", secondary: "#F59E0B", accent: "#FDBA74",
      button: "#F43F5E", buttonText: "#FFFFFF",
    }),
    components: { divider: "gradient", borderRadius: 16 },
    banner: { variant: "gradient" },
    layout: { composition: "hero-split" },
    animations: { preset: "smooth", background: "animated-gradient", effects: ["parallax"] },
  }),
  make({
    slug: "deep-space",
    createdAt: "2025-08-02T21:30:00.000Z",
    name: "Deep Space",
    description: "Indigo nebula gradients, starfield spacing and violet highlights.",
    category: "space",
    tags: ["space", "indigo", "nebula"],
    colors: palette({
      bg: "#050510", surface: "#0B0B1E", card: "#11112B",
      text: "#EEF2FF", muted: "#A5B4FC", border: "#1E1B4B",
      primary: "#6366F1", secondary: "#8B5CF6", accent: "#A78BFA",
      button: "#4F46E5", buttonText: "#FFFFFF",
    }),
    components: { divider: "gradient", borderRadius: 12 },
    banner: { variant: "gradient" },
    layout: { composition: "sidebar" },
    animations: { preset: "cinematic", background: "starfield" },
  }),

  /* ---------------------------------------------------------------------- */
  /* Modern web & creative                                                   */
  /* ---------------------------------------------------------------------- */
  make({
    slug: "frosted-glass",
    createdAt: "2025-07-25T10:10:00.000Z",
    name: "Frosted Glass",
    description: "Floating frosted panels with real perspective depth and a cool slate palette.",
    category: "glassmorphism",
    tags: ["glass", "blur", "modern", "3d"],
    colors: palette({
      bg: "#0B1220", surface: "#121C2F", card: "#17243A",
      text: "#E2E8F0", muted: "#94A3B8", border: "#2B3C55",
      primary: "#818CF8", secondary: "#22D3EE", accent: "#A5B4FC",
      button: "#6366F1", buttonText: "#FFFFFF", link: "#93C5FD",
    }),
    typography: { fontFamily: "IBM Plex Sans", headingWeight: 600 },
    components: { divider: "line", borderRadius: 20, cards: "glass" },
    banner: { variant: "gradient" },
    layout: { composition: "glass-depth", density: "comfortable" },
    animations: {
      preset: "smooth",
      entrance: "blur-reveal",
      background: "floating-orbs",
      effects: ["shimmer", "tilt-3d"],
      interactions: ["hover-lift", "scale-on-hover"],
    },
  }),
  make({
    slug: "neumorphism",
    createdAt: "2025-12-04T21:40:00.000Z",
    name: "Neumorphism",
    description: "Soft extruded surfaces, inset shadows and quiet neutral color.",
    category: "minimalist",
    tags: ["neumorphism", "soft", "surfaces"],
    colors: palette({
      bg: "#E6E9EF", surface: "#E6E9EF", card: "#EDF0F5",
      text: "#3A4052", muted: "#7A8296", border: "#D7DBE3",
      primary: "#4F6BED", secondary: "#8B96B8", accent: "#6D85F0",
    }),
    typography: { fontFamily: "IBM Plex Sans", headingWeight: 600, headingSize: 32 },
    components: { borderRadius: 24, divider: "none", cards: "elevated", badges: "flat" },
    banner: { variant: "minimal" },
    layout: { composition: "stack", align: "center", density: "comfortable" },
    animations: { preset: "subtle", interactions: ["hover-lift"] },
  }),
  make({
    slug: "bento-grid",
    createdAt: "2025-12-04T22:00:00.000Z",
    name: "Bento Grid",
    description: "Asymmetric tiles of different sizes, packed like a bento box.",
    category: "creative",
    tags: ["bento", "grid", "tiles"],
    colors: palette({
      bg: "#0C0C10", surface: "#14141A", card: "#1B1B23",
      text: "#F4F4F5", muted: "#A1A1AA", border: "#2A2A34",
      primary: "#F472B6", secondary: "#38BDF8", accent: "#FBBF24",
      gradientFrom: "#F472B6", gradientTo: "#38BDF8",
    }),
    typography: { fontFamily: "Inter", headingWeight: 700, headingSize: 30 },
    components: { borderRadius: 22, divider: "none", cards: "elevated", badges: "flat" },
    banner: { variant: "minimal" },
    layout: { composition: "bento", density: "comfortable" },
    animations: { preset: "dynamic", effects: ["shimmer"], interactions: ["hover-lift"] },
  }),
  make({
    slug: "gradient-flow",
    createdAt: "2025-12-04T22:20:00.000Z",
    name: "Gradient Flow",
    description: "Fluid color fields that never settle, with floating light.",
    category: "gradient",
    tags: ["gradient", "fluid", "color"],
    colors: palette({
      bg: "#0A0714", surface: "#140E24", card: "#1C1433",
      text: "#FDF4FF", muted: "#D8B4FE", border: "#3B2A63",
      primary: "#E879F9", secondary: "#38BDF8", accent: "#F0ABFC",
      gradientFrom: "#E879F9", gradientTo: "#38BDF8",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 700, headingSize: 44 },
    components: { borderRadius: 26, divider: "gradient", cards: "glass" },
    banner: { variant: "gradient" },
    layout: { composition: "poster", align: "center", density: "airy" },
    animations: { preset: "cinematic", background: "liquid", effects: ["aurora"] },
  }),
  make({
    slug: "brutalist-web",
    createdAt: "2025-12-04T22:40:00.000Z",
    name: "Brutalist Web",
    description: "Massive type, thick borders, primary colors and zero apology.",
    category: "creative",
    tags: ["brutalist", "bold", "primary"],
    colors: palette({
      bg: "#FFFDF5", surface: "#FFE873", card: "#FFFFFF",
      text: "#0A0A0A", muted: "#3F3F46", border: "#0A0A0A",
      primary: "#2563EB", secondary: "#DC2626", accent: "#FACC15",
      buttonText: "#FFFFFF",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 900, headingSize: 52, letterSpacing: -1, lineHeight: 1.25 },
    components: { borderRadius: 0, divider: "line", borderWidth: 4, shadows: false, cards: "flat", badges: "flat-square", buttons: "solid" },
    banner: { variant: "minimal" },
    layout: { composition: "stack", density: "compact", maxWidth: 1000 },
    animations: { preset: "dynamic", interactions: ["magnetic-buttons", "scale-on-hover"] },
  }),
  make({
    slug: "studio-3d",
    createdAt: "2025-12-04T23:00:00.000Z",
    name: "3D Creative Studio",
    description: "Floating depth, perspective tilt and objects that hover.",
    category: "creative",
    tags: ["3d", "depth", "studio"],
    colors: palette({
      bg: "#0A0A0F", surface: "#12121A", card: "#1A1A25",
      text: "#F5F5FA", muted: "#9CA3C4", border: "#2B2B3D",
      primary: "#818CF8", secondary: "#F472B6", accent: "#38BDF8",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 700, headingSize: 40 },
    components: { borderRadius: 20, divider: "none", cards: "glass" },
    banner: { variant: "gradient" },
    layout: { composition: "canvas", density: "airy" },
    animations: { preset: "cinematic", effects: ["tilt-3d"], interactions: ["floating-elements"] },
  }),
  make({
    slug: "gallery-creative",
    createdAt: "2025-06-10T13:25:00.000Z",
    name: "Gallery Creative",
    description: "Gallery-wall pink and lilac with editorial serif headings.",
    category: "creative",
    tags: ["creative", "art", "serif"],
    colors: palette({
      bg: "#14090D", surface: "#1C0D14", card: "#24111B",
      text: "#FFF1F2", muted: "#FDA4AF", border: "#4C0519",
      primary: "#FB7185", secondary: "#C084FC", accent: "#F0ABFC",
      button: "#E11D48", buttonText: "#FFFFFF",
    }),
    typography: { fontFamily: "Georgia", headingWeight: 700, headingSize: 38 },
    components: { divider: "gradient", borderRadius: 14, badges: "social" },
    banner: { variant: "gradient" },
    layout: { composition: "magazine" },
    animations: { preset: "smooth", effects: ["shimmer"] },
  }),

  /* ---------------------------------------------------------------------- */
  /* Developer & tech                                                        */
  /* ---------------------------------------------------------------------- */
  make({
    slug: "terminal-green",
    createdAt: "2025-07-06T23:15:00.000Z",
    name: "Terminal Green",
    description: "Phosphor green on black — no gradients, no mercy.",
    category: "terminal",
    tags: ["terminal", "hacker", "mono"],
    colors: palette({
      bg: "#050505", surface: "#0B0B0B", card: "#101010",
      text: "#DCFCE7", muted: "#4D7C5A", border: "#1F2A22",
      primary: "#22C55E", secondary: "#4ADE80", accent: "#86EFAC",
      button: "#16A34A", buttonText: "#04150B",
    }),
    typography: { fontFamily: "JetBrains Mono", headingWeight: 700, letterSpacing: 0 },
    components: { divider: "none", borderRadius: 0, shadows: false, gradients: false, badges: "flat-square" },
    banner: { variant: "typing" },
    layout: { composition: "terminal" },
    animations: { preset: "subtle", effects: ["typing"], entrance: "none" },
  }),
  make({
    slug: "linux-terminal",
    createdAt: "2025-12-04T23:20:00.000Z",
    name: "Linux Terminal",
    description: "A real shell window: prompt lines, logs and a blinking cursor.",
    category: "terminal",
    tags: ["linux", "shell", "logs"],
    colors: palette({
      bg: "#0C0C0C", surface: "#131313", card: "#191919",
      text: "#E5E5E5", muted: "#8A8A8A", border: "#262626",
      primary: "#4ADE80", secondary: "#60A5FA", accent: "#FCD34D",
      button: "#15803D", buttonText: "#FFFFFF",
    }),
    typography: { fontFamily: "JetBrains Mono", headingWeight: 700, headingSize: 30, bodySize: 14 },
    components: { divider: "none", borderRadius: 8, shadows: false, gradients: false, badges: "flat-square" },
    banner: { variant: "typing" },
    layout: { composition: "terminal", density: "compact" },
    animations: { preset: "smooth", effects: ["typing", "count-up"], entrance: "none" },
  }),
  make({
    slug: "vs-code",
    createdAt: "2025-12-04T23:40:00.000Z",
    name: "VS Code Inspired",
    description: "An editor layout: activity rail, tabs and syntax-colored accents.",
    category: "professional",
    tags: ["editor", "vscode", "dev"],
    colors: palette({
      bg: "#1E1E1E", surface: "#252526", card: "#2D2D30",
      text: "#D4D4D4", muted: "#9DA5B4", border: "#3E3E42",
      primary: "#007ACC", secondary: "#4EC9B0", accent: "#C586C0",
      button: "#0E639C", buttonText: "#FFFFFF",
    }),
    typography: { fontFamily: "IBM Plex Sans", headingWeight: 600, headingSize: 26, bodySize: 13 },
    components: { divider: "line", borderRadius: 4, shadows: false, badges: "flat-square" },
    banner: { variant: "minimal" },
    layout: { composition: "sidebar", density: "compact", maxWidth: 1020 },
    animations: { preset: "subtle" },
  }),
  make({
    slug: "blueprint",
    createdAt: "2025-12-05T00:00:00.000Z",
    name: "Blueprint Engineering",
    description: "Technical blue, measured grid and drawing-board typography.",
    category: "professional",
    tags: ["blueprint", "engineering", "grid"],
    colors: palette({
      bg: "#0A2540", surface: "#0D2E4D", card: "#103A5E",
      text: "#E6F7FF", muted: "#8FC7E8", border: "#1D5B87",
      primary: "#67E8F9", secondary: "#93C5FD", accent: "#A5F3FC",
      button: "#0891B2", buttonText: "#04141C",
    }),
    typography: { fontFamily: "IBM Plex Sans", headingWeight: 600, headingSize: 28, letterSpacing: 0.4 },
    components: { borderRadius: 0, divider: "line", borderWidth: 1, shadows: false, badges: "flat-square" },
    banner: { variant: "minimal" },
    layout: { composition: "hud", density: "comfortable" },
    animations: { preset: "subtle", background: "moving-grid", entrance: "fade-in" },
  }),
  make({
    slug: "developer-dashboard",
    createdAt: "2025-12-05T00:20:00.000Z",
    name: "Developer Dashboard",
    description: "Metrics, charts and widgets arranged like a real dashboard.",
    category: "professional",
    tags: ["dashboard", "metrics", "widgets"],
    colors: palette({
      bg: "#0B0F14", surface: "#111820", card: "#16202B",
      text: "#E7EEF6", muted: "#8FA3B8", border: "#243447",
      primary: "#38BDF8", secondary: "#34D399", accent: "#FBBF24",
    }),
    typography: { fontFamily: "Inter", headingWeight: 600, headingSize: 28 },
    components: { borderRadius: 12, divider: "line", cards: "elevated", badges: "flat" },
    banner: { variant: "minimal" },
    layout: { composition: "bento", density: "compact" },
    animations: { preset: "dynamic", effects: ["count-up"], interactions: ["hover-lift"] },
  }),
  make({
    slug: "ai-neural",
    createdAt: "2025-12-05T00:40:00.000Z",
    name: "AI Neural Network",
    description: "Connected nodes, violet-to-blue propagation and a living background.",
    category: "creative",
    tags: ["ai", "neural", "nodes", "violet"],
    colors: palette({
      bg: "#07060F", surface: "#0E0C1C", card: "#151228",
      text: "#EDE9FE", muted: "#A5A0D6", border: "#241E45",
      primary: "#8B5CF6", secondary: "#38BDF8", accent: "#C4B5FD",
      gradientFrom: "#8B5CF6", gradientTo: "#38BDF8",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 700, headingSize: 36 },
    components: { borderRadius: 18, divider: "gradient", cards: "glass" },
    banner: { variant: "gradient" },
    layout: { composition: "canvas" },
    animations: { preset: "cinematic", background: "particles-network", effects: ["particles"] },
  }),

  /* ---------------------------------------------------------------------- */
  /* Artistic & experimental                                                 */
  /* ---------------------------------------------------------------------- */
  make({
    slug: "monochrome-steel",
    createdAt: "2025-05-28T09:05:00.000Z",
    name: "Monochrome Steel",
    description: "Graphite and steel with surgical contrast and zero color noise.",
    category: "monochrome",
    tags: ["monochrome", "steel", "contrast"],
    colors: palette({
      bg: "#0A0A0A", surface: "#141414", card: "#1A1A1A",
      text: "#F5F5F5", muted: "#8C8C8C", border: "#2E2E2E",
      primary: "#E5E5E5", secondary: "#A3A3A3", accent: "#FAFAFA",
      button: "#404040", buttonText: "#FFFFFF",
    }),
    typography: { fontFamily: "IBM Plex Sans", headingWeight: 600 },
    components: { divider: "line", borderRadius: 4, badges: "flat" },
    banner: { variant: "waving" },
    layout: { composition: "stack" },
    animations: { preset: "subtle" },
  }),
  make({
    slug: "neon-grid",
    createdAt: "2025-09-20T18:05:00.000Z",
    name: "Neon Grid",
    description: "High-voltage green over a black grid — terminal energy, modern layout.",
    category: "neon",
    tags: ["neon", "green", "grid"],
    colors: palette({
      bg: "#050B07", surface: "#08140D", card: "#0B1C12",
      text: "#F0FDF4", muted: "#86EFAC", border: "#14532D",
      primary: "#22C55E", secondary: "#A3E635", accent: "#4ADE80",
      button: "#16A34A", buttonText: "#04150B",
    }),
    components: { divider: "dots", borderRadius: 6, badges: "flat-square" },
    banner: { variant: "typing" },
    layout: { composition: "hero-split" },
    animations: { preset: "dynamic", background: "moving-grid", effects: ["neon-glow"] },
  }),
  make({
    slug: "gaming-rgb",
    createdAt: "2025-09-08T19:40:00.000Z",
    name: "Gaming RGB",
    description: "Loadout-ready violet, red and cyan with an esports edge.",
    category: "gaming",
    tags: ["gaming", "rgb", "esports"],
    colors: palette({
      bg: "#0A0A12", surface: "#111120", card: "#17172B",
      text: "#F8FAFC", muted: "#A5B4FC", border: "#2E2E4F",
      primary: "#7C3AED", secondary: "#F43F5E", accent: "#22D3EE",
      buttonText: "#FFFFFF",
    }),
    components: { divider: "gradient", borderRadius: 10 },
    banner: { variant: "gradient" },
    layout: { composition: "bento" },
    animations: { preset: "dynamic", effects: ["neon-glow"], interactions: ["hover-glow", "scale-on-hover"] },
  }),
  make({
    slug: "executive-slate",
    createdAt: "2025-06-22T08:40:00.000Z",
    name: "Executive Slate",
    description: "Recruiter-friendly navy slate with restrained blue accents.",
    category: "professional",
    tags: ["professional", "career", "navy"],
    colors: palette({
      bg: "#0B1120", surface: "#0F172A", card: "#131F36",
      text: "#F8FAFC", muted: "#94A3B8", border: "#1E293B",
      primary: "#3B82F6", secondary: "#60A5FA", accent: "#93C5FD",
      button: "#2563EB", buttonText: "#FFFFFF",
    }),
    typography: { headingWeight: 600, headingSize: 28 },
    components: { divider: "line", borderRadius: 8, shadows: false },
    banner: { variant: "minimal" },
    layout: { composition: "hero-split" },
    animations: { preset: "subtle" },
  }),
  make({
    slug: "memphis",
    createdAt: "2025-12-05T01:00:00.000Z",
    name: "Memphis Design",
    description: "Squiggles, confetti geometry and loud 80s color blocking.",
    category: "creative",
    tags: ["memphis", "80s", "shapes", "playful"],
    colors: palette({
      bg: "#FFF9F0", surface: "#FFE8D6", card: "#FFFFFF",
      text: "#1A1A1A", muted: "#57534E", border: "#1A1A1A",
      primary: "#F43F5E", secondary: "#0EA5E9", accent: "#FACC15",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 800, headingSize: 42, letterSpacing: -1 },
    components: { borderRadius: 18, divider: "dots", borderWidth: 2, shadows: false, badges: "plastic" },
    banner: { variant: "gradient" },
    layout: { composition: "bento", density: "comfortable" },
    animations: { preset: "dynamic", interactions: ["floating-elements", "scale-on-hover"] },
  }),
  make({
    slug: "vaporwave",
    createdAt: "2025-12-05T01:20:00.000Z",
    name: "Vaporwave",
    description: "Sunset gradient, retro grid, pink chrome and VHS haze.",
    category: "retro",
    tags: ["vaporwave", "vhs", "grid", "pink"],
    colors: palette({
      bg: "#12002B", surface: "#1E0A42", card: "#2A1157",
      text: "#FDF4FF", muted: "#E9A8FF", border: "#4C1D95",
      primary: "#F472B6", secondary: "#22D3EE", accent: "#C084FC",
      gradientFrom: "#F472B6", gradientTo: "#7C3AED",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 700, headingSize: 46, letterSpacing: 2 },
    components: { borderRadius: 4, divider: "gradient", cards: "glass", badges: "plastic" },
    banner: { variant: "gradient" },
    layout: { composition: "poster", align: "center", density: "airy" },
    animations: { preset: "cinematic", background: "moving-grid", effects: ["scanlines", "shimmer"] },
  }),
  make({
    slug: "y2k",
    createdAt: "2025-12-05T01:40:00.000Z",
    name: "Y2K Chrome",
    description: "Liquid chrome, bubble shapes and millennium futurism.",
    category: "retro",
    tags: ["y2k", "chrome", "millennium"],
    colors: palette({
      bg: "#0A0F1F", surface: "#131C33", card: "#1B2745",
      text: "#F0F9FF", muted: "#A5C4E8", border: "#2F4570",
      primary: "#93C5FD", secondary: "#E0E7FF", accent: "#67E8F9",
      button: "#3B82F6", buttonText: "#06101F",
      gradientFrom: "#DBEAFE", gradientTo: "#60A5FA",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 700, headingSize: 44, letterSpacing: -0.5 },
    components: { borderRadius: 24, divider: "gradient", cards: "glass", badges: "plastic" },
    banner: { variant: "gradient" },
    layout: { composition: "canvas", density: "airy" },
    animations: { preset: "dynamic", effects: ["shimmer"], interactions: ["gradient-shift", "scale-on-hover"] },
  }),
  make({
    slug: "bauhaus",
    createdAt: "2025-12-05T02:00:00.000Z",
    name: "Bauhaus",
    description: "Circles, rectangles and primary color on a strict grid.",
    category: "creative",
    tags: ["bauhaus", "geometry", "primary"],
    colors: palette({
      bg: "#F7F3E8", surface: "#FFFFFF", card: "#FFFFFF",
      text: "#111111", muted: "#4B5563", border: "#111111",
      primary: "#D62828", secondary: "#1D4ED8", accent: "#F4B400",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 700, headingSize: 46, letterSpacing: -1, lineHeight: 1.35 },
    components: { borderRadius: 0, divider: "line", borderWidth: 3, shadows: false, cards: "flat", badges: "flat-square" },
    banner: { variant: "gradient" },
    layout: { composition: "stack", density: "comfortable" },
    animations: { preset: "subtle" },
  }),
  make({
    slug: "abstract-art",
    createdAt: "2025-12-05T02:20:00.000Z",
    name: "Abstract Art",
    description: "Layered translucent shapes and a canvas that never repeats.",
    category: "creative",
    tags: ["abstract", "layers", "color"],
    colors: palette({
      bg: "#0C0A12", surface: "#151121", card: "#1D1730",
      text: "#F5F3FF", muted: "#B7A9E0", border: "#332A52",
      primary: "#F97316", secondary: "#8B5CF6", accent: "#22D3EE",
      gradientFrom: "#F97316", gradientTo: "#8B5CF6",
    }),
    typography: { fontFamily: "Georgia", headingWeight: 600, headingSize: 42, letterSpacing: -0.6 },
    components: { borderRadius: 30, divider: "none", cards: "glass", badges: "social" },
    banner: { variant: "gradient" },
    layout: { composition: "canvas", density: "airy" },
    animations: { preset: "cinematic", background: "liquid", effects: ["particles"] },
  }),
  make({
    slug: "liquid-chrome",
    createdAt: "2025-12-05T02:40:00.000Z",
    name: "Liquid Chrome",
    description: "Morphing chrome, specular reflections and cold light on a dark stage.",
    category: "creative",
    tags: ["chrome", "metal", "liquid", "3d"],
    colors: palette({
      bg: "#0A0B0E", surface: "#13151B", card: "#1B1E27",
      text: "#F8FAFC", muted: "#A8B0C2", border: "#2E3340",
      primary: "#CBD5E1", secondary: "#94A3B8", accent: "#E2E8F0",
      button: "#475569", buttonText: "#F8FAFC",
      gradientFrom: "#E2E8F0", gradientTo: "#64748B",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 800, headingSize: 44, letterSpacing: -1 },
    components: { borderRadius: 22, divider: "gradient", cards: "glass", badges: "flat" },
    banner: { variant: "gradient" },
    layout: { composition: "chrome" },
    animations: {
      preset: "cinematic",
      entrance: "zoom-in",
      background: "liquid",
      effects: ["shimmer", "noise"],
      interactions: ["gradient-shift", "hover-lift"],
      trigger: "scroll",
    },
  }),
  make({
    slug: "digital-island",
    createdAt: "2026-02-14T10:00:00.000Z",
    name: "Digital Island",
    description: "A floating low-poly island with water, clouds and project nodes in CSS 3D.",
    category: "creative",
    tags: ["island", "low-poly", "nature", "3d"],
    colors: palette({
      bg: "#04121A", surface: "#082330", card: "#0B2C3B",
      text: "#ECFEFF", muted: "#8FB8C4", border: "#154354",
      primary: "#34D399", secondary: "#22D3EE", accent: "#FBBF24",
      button: "#0D9488", buttonText: "#FFFFFF",
      gradientFrom: "#34D399", gradientTo: "#22D3EE",
    }),
    typography: { fontFamily: "Space Grotesk", headingWeight: 700, headingSize: 38 },
    components: { borderRadius: 20, divider: "gradient", cards: "glass" },
    banner: { variant: "gradient" },
    layout: { composition: "island", density: "airy" },
    animations: {
      preset: "cinematic",
      entrance: "fade-up",
      background: "floating-orbs",
      effects: ["particles", "wave"],
      interactions: ["floating-elements", "hover-lift"],
      trigger: "scroll",
    },
  }),
];

/**
 * The 3D collection is generated from a compact seed table so every entry
 * shares the same validation path as the core library.
 */
function createThreeDThemes(): BuiltinTheme[] {
  return THREE_D_THEME_SEEDS.map((seed, index) =>
    make({
      slug: seed.slug,
      createdAt: new Date(
        Date.UTC(2026, 2, 1 + Math.floor(index / 10), 10, (index % 10) * 5),
      ).toISOString(),
      name: seed.name,
      description: seed.description,
      category: seed.category,
      tags: ["3d", ...seed.tags.filter((tag) => tag !== "3d")],
      colors: palette(seed.colors),
      typography: {
        fontFamily: seed.fontFamily ?? (index % 2 === 0 ? "Space Grotesk" : "Inter"),
        headingWeight: 700,
        headingSize: seed.headingSize ?? 42,
      },
      components: {
        borderRadius: seed.radius ?? 18,
        cards: seed.cards ?? "glass",
        divider: "gradient",
        shadows: true,
      },
      banner: { variant: "gradient" },
      layout: {
        composition: seed.composition,
        density: seed.density ?? "comfortable",
        align: "center",
      },
      animations: {
        preset: seed.preset,
        entrance: seed.entrance ?? "fade-up",
        interactions: seed.interactions ?? ["hover-lift"],
        effects: seed.effects,
        background: seed.background,
        trigger: "scroll",
      },
    }),
  );
}

/**
 * Every built-in theme passes through its category identity exactly once, here,
 * so typography and motion are coherent across the whole library without
 * rewriting each definition. Palettes and compositions remain per theme.
 */
export const BUILTIN_THEMES: BuiltinTheme[] = [
  ...CORE_BUILTIN_THEMES,
  ...createThreeDThemes(),
].map((entry) => ({
  ...entry,
  theme: applyIdentity(entry.theme, entry.theme.category),
}));

export function getBuiltinTheme(slug: string) {
  return BUILTIN_THEMES.find((theme) => theme.slug === slug);
}

export const BUILTIN_THEME_COUNT = BUILTIN_THEMES.length;

export const BUILTIN_CATEGORY_COUNTS = countCategories();

function countCategories() {
  const counts: Record<string, number> = {};
  for (const theme of BUILTIN_THEMES) {
    counts[theme.theme.category] = (counts[theme.theme.category] ?? 0) + 1;
  }
  return counts;
}
