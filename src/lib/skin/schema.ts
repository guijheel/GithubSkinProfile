import { z } from "zod";

const hexColor = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Use a hex color such as #7C5CFC");

export const SOCIAL_PLATFORMS = [
  { id: "github", label: "GitHub", logo: "github", color: "181717" },
  { id: "x", label: "X / Twitter", logo: "x", color: "000000" },
  { id: "linkedin", label: "LinkedIn", logo: "linkedin", color: "0A66C2" },
  { id: "discord", label: "Discord", logo: "discord", color: "5865F2" },
  { id: "devto", label: "Dev.to", logo: "devdotto", color: "0A0A0A" },
  { id: "medium", label: "Medium", logo: "medium", color: "000000" },
  { id: "youtube", label: "YouTube", logo: "youtube", color: "FF0000" },
  { id: "instagram", label: "Instagram", logo: "instagram", color: "E4405F" },
  { id: "stackoverflow", label: "Stack Overflow", logo: "stackoverflow", color: "F58025" },
  { id: "bluesky", label: "Bluesky", logo: "bluesky", color: "0285FF" },
] as const;

export type SocialPlatformId = (typeof SOCIAL_PLATFORMS)[number]["id"];
const socialPlatformIds = SOCIAL_PLATFORMS.map((platform) => platform.id) as [
  SocialPlatformId,
  ...SocialPlatformId[],
];

export const socialSchema = z.object({
  platform: z.enum(socialPlatformIds),
  url: z.string().trim().min(1).max(300),
});

export const themeSchema = z.object({
  mode: z.enum(["dark", "light"]).default("dark"),
  accent: hexColor.default("#7C5CFC"),
  title: hexColor.default("#FAFAFA"),
  text: hexColor.default("#A1A1AA"),
  badge: hexColor.default("#7C5CFC"),
  background: hexColor.default("#09090B"),
  border: hexColor.default("#27272A"),
  divider: z.enum(["none", "line", "gradient", "dots"]).default("gradient"),
});

export const identitySchema = z.object({
  displayName: z.string().trim().max(80).default(""),
  headline: z.string().trim().max(140).default(""),
  bio: z.string().trim().max(800).default(""),
  location: z.string().trim().max(80).default(""),
  website: z.string().trim().max(200).default(""),
  email: z.string().trim().max(140).default(""),
  socials: z.array(socialSchema).max(10).default([]),
});

export const headerSchema = z.object({
  variant: z.enum(["banner", "typing", "gradient", "minimal"]).default("banner"),
  bannerUrl: z.string().trim().max(500).default(""),
  typingLines: z.array(z.string().trim().max(100)).max(5).default([]),
  showAvatar: z.boolean().default(false),
  avatarSize: z.number().int().min(60).max(220).default(110),
  subtitle: z.string().trim().max(140).default(""),
});

export const widgetsSchema = z.object({
  stats: z
    .object({
      enabled: z.boolean().default(true),
      showIcons: z.boolean().default(true),
      includeAllCommits: z.boolean().default(true),
    })
    .default({}),
  languages: z
    .object({
      enabled: z.boolean().default(true),
      layout: z.enum(["compact", "normal"]).default("compact"),
      count: z.number().int().min(3).max(20).default(8),
    })
    .default({}),
  streak: z.object({ enabled: z.boolean().default(true) }).default({}),
  trophies: z
    .object({
      enabled: z.boolean().default(false),
      columns: z.number().int().min(3).max(8).default(6),
    })
    .default({}),
  activity: z
    .object({
      enabled: z.boolean().default(false),
      days: z.number().int().min(7).max(90).default(30),
    })
    .default({}),
  visitors: z
    .object({
      enabled: z.boolean().default(true),
      label: z.string().trim().max(40).default("Profile views"),
    })
    .default({}),
  socialBadges: z.object({ enabled: z.boolean().default(true) }).default({}),
});

export const sectionSchema = z.object({
  id: z.string().trim().min(1).max(60),
  title: z.string().trim().max(100).default(""),
  body: z.string().max(5000).default(""),
  enabled: z.boolean().default(true),
});

export const skinConfigSchema = z.object({
  version: z.number().int().default(1),
  identity: identitySchema,
  theme: themeSchema,
  header: headerSchema,
  about: z
    .object({
      enabled: z.boolean().default(true),
      title: z.string().trim().max(100).default("About me"),
      body: z.string().max(4000).default(""),
    })
    .default({}),
  widgets: widgetsSchema,
  techStack: z.array(z.string().trim().max(60)).max(40).default([]),
  sections: z.array(sectionSchema).max(12).default([]),
  footer: z
    .object({
      enabled: z.boolean().default(true),
      text: z.string().trim().max(200).default(""),
    })
    .default({}),
  customMarkdown: z.string().max(20000).default(""),
});

export type SkinConfig = z.infer<typeof skinConfigSchema>;
export type SkinTheme = z.infer<typeof themeSchema>;
export type SkinSection = z.infer<typeof sectionSchema>;
export type SocialLink = z.infer<typeof socialSchema>;

export const defaultSkinConfig: SkinConfig = {
  version: 1,
  identity: {
    displayName: "",
    headline: "",
    bio: "",
    location: "",
    website: "",
    email: "",
    socials: [{ platform: "github", url: "https://github.com" }],
  },
  theme: {
    mode: "dark",
    accent: "#7C5CFC",
    title: "#FAFAFA",
    text: "#A1A1AA",
    badge: "#7C5CFC",
    background: "#09090B",
    border: "#27272A",
    divider: "gradient",
  },
  header: {
    variant: "banner",
    bannerUrl: "",
    typingLines: [],
    showAvatar: false,
    avatarSize: 110,
    subtitle: "",
  },
  about: {
    enabled: true,
    title: "About me",
    body: "",
  },
  widgets: {
    stats: { enabled: true, showIcons: true, includeAllCommits: true },
    languages: { enabled: true, layout: "compact", count: 8 },
    streak: { enabled: true },
    trophies: { enabled: false, columns: 6 },
    activity: { enabled: false, days: 30 },
    visitors: { enabled: true, label: "Profile views" },
    socialBadges: { enabled: true },
  },
  techStack: [],
  sections: [],
  footer: {
    enabled: true,
    text: "",
  },
  customMarkdown: "",
};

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

/** Parses stored JSON into a valid config, filling any missing fields. */
export function parseSkinConfig(value: unknown): SkinConfig {
  const merged = deepMerge(defaultSkinConfig, value);
  const parsed = skinConfigSchema.safeParse(merged);
  if (!parsed.success) return defaultSkinConfig;
  return parsed.data;
}

/** Validates user input, returning field errors suitable for a form response. */
export function validateSkinConfig(value: unknown) {
  return skinConfigSchema.safeParse(value);
}

export const THEME_PRESETS: { id: string; name: string; colors: Pick<SkinTheme, "accent" | "title" | "text" | "badge" | "background" | "border"> }[] = [
  {
    id: "midnight",
    name: "Midnight Purple",
    colors: { accent: "#7C5CFC", title: "#FAFAFA", text: "#A1A1AA", badge: "#7C5CFC", background: "#09090B", border: "#27272A" },
  },
  {
    id: "ocean",
    name: "Ocean Blue",
    colors: { accent: "#38BDF8", title: "#F0F9FF", text: "#94A3B8", badge: "#0EA5E9", background: "#0B1220", border: "#1E293B" },
  },
  {
    id: "neon",
    name: "Neon Green",
    colors: { accent: "#22C55E", title: "#F0FDF4", text: "#86EFAC", badge: "#16A34A", background: "#050B07", border: "#14532D" },
  },
  {
    id: "cyberpunk",
    name: "Cyberpunk",
    colors: { accent: "#F0ABFC", title: "#FDE68A", text: "#67E8F9", badge: "#EC4899", background: "#12071B", border: "#4C1D95" },
  },
  {
    id: "apple",
    name: "Apple Inspired",
    colors: { accent: "#0A84FF", title: "#F5F5F7", text: "#86868B", badge: "#0A84FF", background: "#1C1C1E", border: "#38383A" },
  },
  {
    id: "light",
    name: "Paper",
    colors: { accent: "#4F46E5", title: "#0F172A", text: "#475569", badge: "#4F46E5", background: "#FFFFFF", border: "#E2E8F0" },
  },
];
