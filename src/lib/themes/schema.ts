import { z } from "zod";
import { THEME_SCHEMA_VERSION, migrateThemeInput } from "@/lib/themes/compat";
import {
  ANIMATION_BACKGROUND_IDS,
  ANIMATION_EASINGS,
  ANIMATION_EFFECT_IDS,
  ANIMATION_ENTRANCE_IDS,
  ANIMATION_INTERACTION_IDS,
  ANIMATION_PRESETS,
  ANIMATION_TIMELINE_TARGETS,
  ANIMATION_TRIGGERS,
  THEME_COMPOSITION_IDS,
} from "@/lib/themes/catalog";

/**
 * Theme format v1 (see THEME_FORMAT.md).
 * Stored as JSON, exported verbatim and imported with strict validation.
 */

export { THEME_SCHEMA_VERSION } from "@/lib/themes/compat";

export const THEME_CATEGORIES = [
  { id: "dark", label: "Dark" },
  { id: "light", label: "Light" },
  { id: "minimalist", label: "Minimalist" },
  { id: "cyberpunk", label: "Cyberpunk" },
  { id: "neon", label: "Neon" },
  { id: "retro", label: "Retro / Vintage" },
  { id: "gaming", label: "Gaming" },
  { id: "anime", label: "Anime Inspired" },
  { id: "nature", label: "Nature" },
  { id: "ocean", label: "Ocean" },
  { id: "space", label: "Space" },
  { id: "glassmorphism", label: "Glassmorphism" },
  { id: "gradient", label: "Gradient" },
  { id: "terminal", label: "Terminal / Hacker" },
  { id: "professional", label: "Professional" },
  { id: "creative", label: "Creative / Artistic" },
  { id: "monochrome", label: "Monochrome" },
  { id: "custom", label: "Custom" },
] as const;

export type ThemeCategory = (typeof THEME_CATEGORIES)[number]["id"];
const categoryIds = THEME_CATEGORIES.map((category) => category.id) as [
  ThemeCategory,
  ...ThemeCategory[],
];

const hexColor = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Colors must be hex values such as #7C5CFC");

export const FONT_OPTIONS = [
  { id: "Inter", label: "Inter — modern sans" },
  { id: "Space Grotesk", label: "Space Grotesk — geometric" },
  { id: "IBM Plex Sans", label: "IBM Plex Sans — technical" },
  { id: "JetBrains Mono", label: "JetBrains Mono — code" },
  { id: "Georgia", label: "Georgia — editorial serif" },
  { id: "system-ui", label: "System UI — native" },
] as const;

const fontFamily = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[A-Za-z0-9 ,\-']+$/, "Invalid font family");

export const themeColorsSchema = z.object({
  background: hexColor.default("#09090B"),
  surface: hexColor.default("#121216"),
  card: hexColor.default("#18181B"),
  primary: hexColor.default("#8B5CF6"),
  secondary: hexColor.default("#6366F1"),
  accent: hexColor.default("#C084FC"),
  text: hexColor.default("#FAFAFA"),
  muted: hexColor.default("#A1A1AA"),
  border: hexColor.default("#27272A"),
  link: hexColor.default("#8B5CF6"),
  button: hexColor.default("#7C5CFC"),
  buttonText: hexColor.default("#FFFFFF"),
  badge: hexColor.default("#7C5CFC"),
  gradientFrom: hexColor.default("#7C5CFC"),
  gradientTo: hexColor.default("#3B82F6"),
});

export const themeTypographySchema = z.object({
  fontFamily: fontFamily.default("Inter"),
  headingWeight: z.number().int().min(300).max(900).default(700),
  bodyWeight: z.number().int().min(300).max(700).default(400),
  headingSize: z.number().int().min(20).max(64).default(30),
  bodySize: z.number().int().min(12).max(20).default(15),
  letterSpacing: z.number().min(-1).max(4).default(0),
  lineHeight: z.number().min(1.2).max(2).default(1.6),
});

const borderRadiusValue = z.preprocess(
  (value) =>
    typeof value === "string" && /^\d{1,2}px$/.test(value.trim())
      ? Number(value.trim().slice(0, -2))
      : value,
  z.number().int().min(0).max(32).default(12),
);

export const themeComponentsSchema = z.object({
  borderRadius: borderRadiusValue,
  shadows: z.boolean().default(true),
  gradients: z.boolean().default(true),
  borders: z.boolean().default(true),
  borderWidth: z.number().int().min(0).max(4).default(1),
  spacing: z.number().int().min(8).max(40).default(24),
  divider: z.enum(["none", "line", "dots", "gradient"]).default("gradient"),
  icons: z.enum(["outline", "filled", "minimal"]).default("outline"),
  badges: z.enum(["flat", "flat-square", "plastic", "social"]).default("flat-square"),
  buttons: z.enum(["solid", "outline", "ghost"]).default("solid"),
  cards: z.enum(["elevated", "flat", "glass"]).default("elevated"),
});

/** https URL without embedded credentials, or "" when optional. */
export function isSafeHttpsUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

const httpsAsset = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeHttpsUrl, "Must be an https URL without credentials");

const assetUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) =>
      isSafeHttpsUrl(value) ||
      /^data:image\/(png|jpeg|webp|gif);base64,/.test(value),
    "Assets must be https URLs or base64 PNG/JPEG/WebP/GIF",
  );

/** Free text shown in pages: markup and javascript URLs are refused outright. */
const plainText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine(
      (value) => !/<\s*script|javascript:/i.test(value),
      "Markup and javascript URLs are not allowed",
    );

export const themeBannerSchema = z.object({
  variant: z.enum(["gradient", "waving", "typing", "image", "minimal"]).default("gradient"),
  imageUrl: z.union([z.literal(""), httpsAsset]).default(""),
  height: z.number().int().min(100).max(300).default(180),
});

export const themeWidgetsSchema = z.object({
  stats: z.boolean().default(true),
  languages: z.boolean().default(true),
  streak: z.boolean().default(true),
  trophies: z.boolean().default(false),
  activity: z.boolean().default(false),
  visitors: z.boolean().default(true),
  showIcons: z.boolean().default(true),
  layout: z.enum(["compact", "normal"]).default("compact"),
});

const cssVariableName = z
  .string()
  .regex(/^--[a-z0-9-]{1,40}$/, "CSS variables must look like --my-variable");
const cssVariableValue = z
  .string()
  .max(120)
  .regex(/^[^;{}<>]*$/, "CSS variable values cannot contain ; { } < or >");

export const themeLayoutSchema = z.object({
  composition: z.enum(THEME_COMPOSITION_IDS).default("hero-split"),
  align: z.enum(["left", "center"]).default("left"),
  density: z.enum(["compact", "comfortable", "airy"]).default("comfortable"),
  maxWidth: z.number().int().min(640).max(1180).default(860),
});

const entranceIds = ["auto", ...ANIMATION_ENTRANCE_IDS] as [
  "auto",
  ...(typeof ANIMATION_ENTRANCE_IDS)[number][],
];
const presetIds = ANIMATION_PRESETS.map((preset) => preset.id) as [
  (typeof ANIMATION_PRESETS)[number]["id"],
  ...(typeof ANIMATION_PRESETS)[number]["id"][],
];
const easingIds = ANIMATION_EASINGS.map((easing) => easing.id) as [
  (typeof ANIMATION_EASINGS)[number]["id"],
  ...(typeof ANIMATION_EASINGS)[number]["id"][],
];
const triggerIds = ANIMATION_TRIGGERS.map((trigger) => trigger.id) as [
  (typeof ANIMATION_TRIGGERS)[number]["id"],
  ...(typeof ANIMATION_TRIGGERS)[number]["id"][],
];
const timelineTargetIds = ANIMATION_TIMELINE_TARGETS.map((target) => target.id) as [
  (typeof ANIMATION_TIMELINE_TARGETS)[number]["id"],
  ...(typeof ANIMATION_TIMELINE_TARGETS)[number]["id"][],
];

export const themeAnimationTimelineSchema = z.object({
  target: z.enum(timelineTargetIds),
  animation: z.enum(ANIMATION_ENTRANCE_IDS),
  startMs: z.number().int().min(0).max(4000).default(0),
  durationMs: z.number().int().min(100).max(4000).default(700),
});

/**
 * Animations are an independent layer: the same pack can be applied to any
 * palette or composition. Values here are CSS-only; nothing executes script.
 */
export const themeAnimationsSchema = z.object({
  preset: z.enum(presetIds).default("subtle"),
  entrance: z.enum(entranceIds).default("auto"),
  interactions: z.array(z.enum(ANIMATION_INTERACTION_IDS)).max(5).default([]),
  effects: z.array(z.enum(ANIMATION_EFFECT_IDS)).max(6).default([]),
  background: z.enum(ANIMATION_BACKGROUND_IDS).default("none"),
  durationMs: z.number().int().min(100).max(4000).default(500),
  delayMs: z.number().int().min(0).max(2000).default(0),
  intensity: z.number().int().min(0).max(100).default(30),
  speed: z.number().min(0.2).max(3).default(1),
  easing: z.enum(easingIds).default("ease-out"),
  repeat: z.enum(["once", "infinite"]).default("once"),
  trigger: z.enum(triggerIds).default("load"),
  timeline: z.array(themeAnimationTimelineSchema).max(8).default([]),
});

export const themeAdvancedSchema = z.object({
  cssVariables: z
    .record(cssVariableName, cssVariableValue)
    .refine((value) => Object.keys(value).length <= 20, "At most 20 CSS variables")
    .default({}),
  markdownStyle: z.enum(["modern", "classic", "brutalist", "soft"]).default("modern"),
  sectionStyle: z.enum(["plain", "boxed", "underlined"]).default("plain"),
});

export const themeDocumentSchema = z.object({
  schemaVersion: z
    .string()
    .regex(/^1\.\d+\.\d+$/, "Only theme schema 1.x is supported")
    .default(THEME_SCHEMA_VERSION),
  id: z.string().trim().max(80).optional(),
  name: plainText(80).pipe(z.string().min(1, "A theme needs a name")),
  description: plainText(400).default(""),
  author: plainText(80).default("GitHub Skin Studio"),
  authorUrl: z
    .union([z.literal(""), httpsAsset])
    .default(""),
  version: z
    .string()
    .regex(/^\d+\.\d+\.\d+$/, "Use semantic versioning (1.0.0)")
    .default("1.0.0"),
  category: z.enum(categoryIds).default("custom"),
  tags: z.array(plainText(24).pipe(z.string().min(1))).max(8).default([]),
  license: z.enum(["MIT", "Apache-2.0", "CC0-1.0", "CC-BY-4.0", "Proprietary"]).default("MIT"),
  colors: themeColorsSchema.default({}),
  layout: themeLayoutSchema.default({}),
  animations: themeAnimationsSchema.default({}),
  typography: themeTypographySchema.default({}),
  components: themeComponentsSchema.default({}),
  banner: themeBannerSchema.default({}),
  widgets: themeWidgetsSchema.default({}),
  advanced: themeAdvancedSchema.default({}),
  preview: z
    .object({
      thumbnail: assetUrl.nullable().default(null),
      banner: assetUrl.nullable().default(null),
    })
    .default({ thumbnail: null, banner: null }),
});

export type ThemeDocument = z.infer<typeof themeDocumentSchema>;
export type ThemeColors = z.infer<typeof themeColorsSchema>;
export type ThemeLayout = z.infer<typeof themeLayoutSchema>;
export type ThemeAnimations = z.infer<typeof themeAnimationsSchema>;
export type ThemeAnimationTimeline = z.infer<typeof themeAnimationTimelineSchema>;
export type ThemeTypography = z.infer<typeof themeTypographySchema>;
export type ThemeComponents = z.infer<typeof themeComponentsSchema>;
export type ThemeBanner = z.infer<typeof themeBannerSchema>;
export type ThemeWidgets = z.infer<typeof themeWidgetsSchema>;
export type ThemeAdvanced = z.infer<typeof themeAdvancedSchema>;
export type ThemeCategoryId = ThemeCategory;

export const defaultThemeDocument: ThemeDocument = themeDocumentSchema.parse({
  name: "Untitled theme",
});

function deepMerge<T>(base: T, patch: unknown): T {
  if (Array.isArray(base)) return (Array.isArray(patch) ? patch : base) as T;
  if (base && typeof base === "object" && patch && typeof patch === "object") {
    const result: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [key, value] of Object.entries(patch as Record<string, unknown>)) {
      if (!(key in result)) continue;
      result[key] = deepMerge(result[key], value);
    }
    return result as T;
  }
  return (patch === undefined ? base : patch) as T;
}

export type ThemeParseResult =
  | {
      ok: true;
      theme: ThemeDocument;
      migratedFrom?: string | null;
      warnings?: string[];
    }
  | { ok: false; error: string; issues?: string[] };

/** Strict parse used by imports and saves. Missing optional fields get defaults. */
export function parseThemeDocument(value: unknown): ThemeParseResult {
  const migrated = migrateThemeInput(value);
  if (!migrated.ok) return { ok: false, error: migrated.error };
  const input = migrated.value;

  const merged = deepMerge(defaultThemeDocument, {
    ...input,
    schemaVersion: THEME_SCHEMA_VERSION,
  });

  // Records are merged explicitly: the generic merge only keeps known keys.
  const advancedInput = input.advanced as { cssVariables?: unknown } | undefined;
  if (advancedInput?.cssVariables && typeof advancedInput.cssVariables === "object") {
    merged.advanced = {
      ...merged.advanced,
      cssVariables: advancedInput.cssVariables as Record<string, string>,
    };
  }

  const parsed = themeDocumentSchema.safeParse({ ...merged, schemaVersion: THEME_SCHEMA_VERSION });
  if (!parsed.success) {
    return {
      ok: false,
      error: "The theme configuration is invalid.",
      issues: parsed.error.issues.map(
        (issue) => `${issue.path.join(".") || "theme"}: ${issue.message}`,
      ),
    };
  }

  if (JSON.stringify(parsed.data).length > 200_000) {
    return { ok: false, error: "The theme exceeds the 200 KB limit." };
  }
  return {
    ok: true,
    theme: parsed.data,
    migratedFrom: migrated.migratedFrom,
    warnings: migrated.warnings,
  };
}

/** Lenient parse for data read from the database. */
export function coerceThemeDocument(value: unknown): ThemeDocument {
  const parsed = parseThemeDocument(value);
  if (parsed.ok) return parsed.theme;
  return { ...defaultThemeDocument, name: "Recovered theme" };
}

export function isValidThemeDocument(value: unknown): value is ThemeDocument {
  return themeDocumentSchema.safeParse(value).success;
}

export function categoryLabel(id: string) {
  return THEME_CATEGORIES.find((category) => category.id === id)?.label ?? "Custom";
}

export function slugifyTheme(name: string) {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 40) || "theme"
  );
}

export function relativeLuminance(hex: string) {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((character) => character + character)
          .join("")
      : clean;
  const channels = [0, 2, 4].map((offset) => {
    const value = parseInt(full.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [r = 0, g = 0, b = 0] = channels;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isLightTheme(theme: ThemeDocument) {
  return relativeLuminance(theme.colors.background) > 0.45;
}
