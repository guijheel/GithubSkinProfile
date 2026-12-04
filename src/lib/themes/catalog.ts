/**
 * Shared catalogs for the theme format.
 *
 * Everything here is fixed data: no user input is ever interpolated into a CSS
 * class name. The schema, the builder UI, the static site generator and the
 * mixer all read from these lists so they can never drift apart.
 */

export type CatalogEntry = {
  id: string;
  label: string;
  description: string;
};

/* -------------------------------------------------------------------------- */
/* Compositions — structural layouts, not palettes                             */
/* -------------------------------------------------------------------------- */

export const THEME_COMPOSITIONS = [
  {
    id: "hero-split",
    label: "Hero split",
    description: "Identity on the left, stats on the right, content below.",
  },
  {
    id: "poster",
    label: "Poster",
    description: "Full-bleed banner and a giant name, everything centered.",
  },
  {
    id: "magazine",
    label: "Magazine",
    description: "Editorial columns, drop cap and a narrow sidebar.",
  },
  {
    id: "bento",
    label: "Bento grid",
    description: "Asymmetric cards of different sizes, tiles packed together.",
  },
  {
    id: "terminal",
    label: "Terminal",
    description: "A shell window with prompt lines and monospace output.",
  },
  {
    id: "hud",
    label: "Interface HUD",
    description: "Framed panels, corner ticks and numeric readouts.",
  },
  {
    id: "timeline",
    label: "Timeline",
    description: "A vertical rail with numbered nodes for each section.",
  },
  {
    id: "sidebar",
    label: "Sidebar",
    description: "A fixed identity rail on the left, content on the right.",
  },
  {
    id: "stack",
    label: "Stacked blocks",
    description: "Oversized numerals and full-width stacked bands.",
  },
  {
    id: "canvas",
    label: "Floating canvas",
    description: "Cards scattered on an open canvas with depth.",
  },
  {
    id: "cyber-city",
    label: "Cyberpunk city",
    description: "Neon skyline, rain and reflections on a perspective stage.",
  },
  {
    id: "orbit",
    label: "Orbital system",
    description: "Planets on elliptical orbits, stars and a constellation of stats.",
  },
  {
    id: "glass-depth",
    label: "Glass depth",
    description: "Frosted panels floating on a perspective stage.",
  },
  {
    id: "chrome",
    label: "Liquid chrome",
    description: "Morphing metallic forms and specular reflections.",
  },
  {
    id: "island",
    label: "Digital island",
    description: "A floating island with water, clouds and project nodes.",
  },
] as const satisfies readonly CatalogEntry[];

export type ThemeComposition = (typeof THEME_COMPOSITIONS)[number]["id"];
export const THEME_COMPOSITION_IDS = THEME_COMPOSITIONS.map(
  (entry) => entry.id,
) as [ThemeComposition, ...ThemeComposition[]];

export function compositionEntry(id: string): CatalogEntry {
  return (
    THEME_COMPOSITIONS.find((entry) => entry.id === id) ?? THEME_COMPOSITIONS[0]
  );
}

/**
 * What survives the trip into a GitHub README. GitHub strips CSS, so
 * composition and animation detail is lost; the palette, typography weights,
 * badge style and divider are what actually render.
 */
export const COMPOSITION_README_NOTES: Record<ThemeComposition, string> = {
  "hero-split": "Stacked hero in Markdown, centered header fallback.",
  poster: "Centered heading and banner image.",
  magazine: "Single-column prose with section dividers.",
  bento: "Sequential sections; tiles become stacked blocks.",
  terminal: "Code blocks and monospace text only.",
  hud: "Sections become tables and badges.",
  timeline: "Ordered list of sections with dividers.",
  sidebar: "Single column; the rail is dropped.",
  stack: "Numbered headings and dividers.",
  canvas: "Single column with generous spacing.",
  "cyber-city": "Static banner plus Markdown; the 3D skyline is Pages-only.",
  orbit: "Static banner plus Markdown; orbits and planets are Pages-only.",
  "glass-depth": "Flat sections; frosted panels and depth are Pages-only.",
  chrome: "Static banner plus Markdown; the chrome forms are Pages-only.",
  island: "Static banner plus Markdown; the 3D island is Pages-only.",
};

/* -------------------------------------------------------------------------- */
/* Animations                                                                  */
/* -------------------------------------------------------------------------- */

export const ANIMATION_ENTRANCES = [
  { id: "none", label: "None", description: "No entrance animation." },
  { id: "fade-in", label: "Fade in", description: "Opacity only." },
  { id: "fade-up", label: "Fade up", description: "Rises into place." },
  { id: "fade-down", label: "Fade down", description: "Drops into place." },
  { id: "slide-left", label: "Slide left", description: "Enters from the right." },
  { id: "slide-right", label: "Slide right", description: "Enters from the left." },
  { id: "zoom-in", label: "Zoom in", description: "Scales up from 92%." },
  { id: "blur-reveal", label: "Blur reveal", description: "Sharpens from a blur." },
  { id: "stagger-reveal", label: "Stagger reveal", description: "Children arrive one after another." },
] as const satisfies readonly CatalogEntry[];

export type AnimationEntrance = (typeof ANIMATION_ENTRANCES)[number]["id"];
export const ANIMATION_ENTRANCE_IDS = ANIMATION_ENTRANCES.map(
  (entry) => entry.id,
) as [AnimationEntrance, ...AnimationEntrance[]];

export const ANIMATION_INTERACTIONS = [
  { id: "hover-glow", label: "Hover glow", description: "Accent bloom on hover." },
  { id: "hover-lift", label: "Hover lift", description: "Card rises 4px." },
  { id: "magnetic-buttons", label: "Magnetic buttons", description: "Buttons lean toward the pointer." },
  { id: "scale-on-hover", label: "Scale on hover", description: "Subtle 1.02 scale." },
  { id: "border-animation", label: "Border animation", description: "Gradient border sweep." },
  { id: "gradient-shift", label: "Gradient shift", description: "Hue movement on gradients." },
  { id: "floating-elements", label: "Floating elements", description: "Slow vertical drift." },
] as const satisfies readonly CatalogEntry[];

export type AnimationInteraction = (typeof ANIMATION_INTERACTIONS)[number]["id"];
export const ANIMATION_INTERACTION_IDS = ANIMATION_INTERACTIONS.map(
  (entry) => entry.id,
) as [AnimationInteraction, ...AnimationInteraction[]];

export const ANIMATION_EFFECTS = [
  { id: "glitch", label: "Glitch", description: "Chromatic offset on the title." },
  { id: "scanlines", label: "Scanlines", description: "CRT lines over the page." },
  { id: "particles", label: "Particles", description: "Drifting dots layer." },
  { id: "starfield", label: "Starfield", description: "Twinkling stars." },
  { id: "aurora", label: "Aurora", description: "Soft moving light bands." },
  { id: "neon-glow", label: "Neon glow", description: "Layered text and box shadows." },
  { id: "shimmer", label: "Shimmer", description: "Light sweep across cards." },
  { id: "noise", label: "Noise", description: "Fine grain overlay." },
  { id: "parallax", label: "Parallax", description: "Layers move at different speeds." },
  { id: "wave", label: "Wave", description: "Rolling wave shape." },
  { id: "typing", label: "Typing", description: "Monospace caret reveal." },
  { id: "count-up", label: "Count up", description: "Numbers tick upward." },
  { id: "tilt-3d", label: "3D tilt", description: "Perspective tilt on hover." },
  { id: "cursor-trail", label: "Cursor trail", description: "Pointer bloom over the hero on hover (CSS only)." },
] as const satisfies readonly CatalogEntry[];

export type AnimationEffect = (typeof ANIMATION_EFFECTS)[number]["id"];
export const ANIMATION_EFFECT_IDS = ANIMATION_EFFECTS.map(
  (entry) => entry.id,
) as [AnimationEffect, ...AnimationEffect[]];

export const ANIMATION_BACKGROUNDS = [
  { id: "none", label: "Plain", description: "Solid background." },
  { id: "animated-gradient", label: "Animated gradient", description: "Slowly shifting color field." },
  { id: "moving-grid", label: "Moving grid", description: "Perspective grid drift." },
  { id: "floating-orbs", label: "Floating orbs", description: "Blurred color orbs." },
  { id: "starfield", label: "Starfield", description: "Static stars with twinkle." },
  { id: "aurora", label: "Aurora", description: "Polar light bands." },
  { id: "matrix-rain", label: "Matrix rain", description: "Falling code columns." },
  { id: "particles-network", label: "Particles network", description: "Dots and connecting lines." },
  { id: "liquid", label: "Liquid", description: "Warping color blobs." },
] as const satisfies readonly CatalogEntry[];

export type AnimationBackground = (typeof ANIMATION_BACKGROUNDS)[number]["id"];
export const ANIMATION_BACKGROUND_IDS = ANIMATION_BACKGROUNDS.map(
  (entry) => entry.id,
) as [AnimationBackground, ...AnimationBackground[]];

export const ANIMATION_EASINGS = [
  { id: "ease", label: "Ease" },
  { id: "ease-out", label: "Ease out" },
  { id: "ease-in-out", label: "Ease in out" },
  { id: "linear", label: "Linear" },
  { id: "spring", label: "Spring-ish" },
] as const;

export type AnimationEasing = (typeof ANIMATION_EASINGS)[number]["id"];

export const ANIMATION_TRIGGERS = [
  { id: "load", label: "On load", description: "Plays when the page renders." },
  { id: "hover", label: "On hover", description: "Plays when the element is hovered." },
  { id: "scroll", label: "On scroll", description: "CSS scroll-driven where supported, load otherwise." },
] as const;

export type AnimationTrigger = (typeof ANIMATION_TRIGGERS)[number]["id"];

export const ANIMATION_TIMELINE_TARGETS = [
  { id: "hero", label: "Hero" },
  { id: "profile", label: "Profile" },
  { id: "stats", label: "Stats" },
  { id: "cards", label: "Cards" },
  { id: "footer", label: "Footer" },
] as const;

export type AnimationTimelineTarget =
  (typeof ANIMATION_TIMELINE_TARGETS)[number]["id"];

export type AnimationPresetId =
  | "none"
  | "subtle"
  | "smooth"
  | "dynamic"
  | "cinematic"
  | "extreme";

export type AnimationPreset = {
  id: AnimationPresetId;
  label: string;
  description: string;
  entrance: AnimationEntrance;
  effects: AnimationEffect[];
  background: AnimationBackground;
  durationMs: number;
  delayMs: number;
  intensity: number;
  speed: number;
  easing: AnimationEasing;
  repeat: "once" | "infinite";
};

export const ANIMATION_PRESETS: AnimationPreset[] = [
  {
    id: "none",
    label: "None",
    description: "Fully static. Useful for accessibility or very slow devices.",
    entrance: "none",
    effects: [],
    background: "none",
    durationMs: 0,
    delayMs: 0,
    intensity: 0,
    speed: 1,
    easing: "ease",
    repeat: "once",
  },
  {
    id: "subtle",
    label: "Subtle",
    description: "Short fades, no movement. Default for professional themes.",
    entrance: "fade-in",
    effects: [],
    background: "none",
    durationMs: 420,
    delayMs: 0,
    intensity: 20,
    speed: 1,
    easing: "ease-out",
    repeat: "once",
  },
  {
    id: "smooth",
    label: "Smooth",
    description: "Gentle rise with a soft background wash.",
    entrance: "fade-up",
    effects: [],
    background: "animated-gradient",
    durationMs: 700,
    delayMs: 80,
    intensity: 45,
    speed: 1,
    easing: "ease-out",
    repeat: "once",
  },
  {
    id: "dynamic",
    label: "Dynamic",
    description: "Staggered cards, hover lift and a moving grid.",
    entrance: "stagger-reveal",
    effects: [],
    background: "moving-grid",
    durationMs: 620,
    delayMs: 60,
    intensity: 60,
    speed: 1.2,
    easing: "spring",
    repeat: "once",
  },
  {
    id: "cinematic",
    label: "Cinematic",
    description: "Parallax layers, slow aurora and a long reveal.",
    entrance: "blur-reveal",
    effects: ["parallax", "shimmer"],
    background: "aurora",
    durationMs: 1200,
    delayMs: 120,
    intensity: 70,
    speed: 0.7,
    easing: "ease-in-out",
    repeat: "once",
  },
  {
    id: "extreme",
    label: "Extreme",
    description: "Glitch, scanlines and neon. Opt-in, never a default.",
    entrance: "zoom-in",
    effects: ["glitch", "scanlines", "neon-glow"],
    background: "starfield",
    durationMs: 520,
    delayMs: 0,
    intensity: 100,
    speed: 1.4,
    easing: "linear",
    repeat: "infinite",
  },
];

export function animationPreset(id: string): AnimationPreset {
  return (
    ANIMATION_PRESETS.find((preset) => preset.id === id) ??
    ANIMATION_PRESETS[ANIMATION_PRESETS.length - 1]!
  );
}

/** Rough cost signal shown in the builder so effects stay honest. */
export function animationCost(effects: readonly string[]): "low" | "medium" | "high" {
  const heavy = effects.filter((effect) =>
    ["particles", "starfield", "aurora", "cursor-trail", "parallax", "wave"].includes(effect),
  ).length;
  if (heavy >= 3) return "high";
  if (heavy >= 1) return "medium";
  return "low";
}
