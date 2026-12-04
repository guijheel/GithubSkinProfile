import { parseSkinConfig, type SkinConfig } from "@/lib/skin/schema";
import { DEMO_PROFILE } from "@/lib/skin/templates";
import { applyThemeToSkinConfig } from "@/lib/themes/apply";
import type { ThemeDocument } from "@/lib/themes/schema";

export type ThemeProfileInput = {
  username: string;
  name?: string | null;
  bio?: string | null;
  location?: string | null;
  blog?: string | null;
  email?: string | null;
};

/**
 * Creates a brand-new skin from a theme. This is the only place where a theme
 * contributes defaults (widget selection, typing line, footer credit) because
 * a new skin has no content yet. Applying a theme to an existing skin goes
 * through `applyThemeToSkinConfig`, which preserves all profile content.
 *
 * Typography, radius and spacing are preview-only properties because GitHub
 * does not allow custom CSS on profiles.
 */
export function themeToSkinConfig(
  theme: ThemeDocument,
  profile: ThemeProfileInput,
): SkinConfig {
  const typingLines =
    theme.banner.variant === "typing"
      ? [profile.bio || theme.name].filter(Boolean).slice(0, 3)
      : [];

  const content = parseSkinConfig({
    identity: {
      displayName: profile.name ?? "",
      headline: "",
      bio: profile.bio ?? theme.description,
      location: profile.location ?? "",
      website: profile.blog ?? "",
      email: profile.email ?? "",
      socials: [{ platform: "github", url: `https://github.com/${profile.username}` }],
    },
    header: {
      variant: "banner",
      bannerUrl: "",
      typingLines,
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
      stats: { enabled: theme.widgets.stats, showIcons: theme.widgets.showIcons, includeAllCommits: true },
      languages: {
        enabled: theme.widgets.languages,
        layout: theme.widgets.layout,
        count: 8,
      },
      streak: { enabled: theme.widgets.streak },
      trophies: { enabled: theme.widgets.trophies, columns: 6 },
      activity: { enabled: theme.widgets.activity, days: 30 },
      visitors: { enabled: theme.widgets.visitors, label: "Profile views" },
      socialBadges: { enabled: true },
    },
    techStack: [],
    sections: [],
    footer: {
      enabled: true,
      text: `Theme: ${theme.name} · designed with GitHub Skin Studio`,
    },
  });

  return applyThemeToSkinConfig(content, theme);
}

export function themePreviewProfile() {
  return {
    username: DEMO_PROFILE.username,
    name: "The Octocat",
    avatar: DEMO_PROFILE.avatar,
    bio: "Full-stack engineer crafting developer tools and interfaces.",
    location: "San Francisco, CA",
    blog: "github.blog",
    email: null,
  };
}

export function themePreviewConfig(theme: ThemeDocument) {
  return themeToSkinConfig(theme, {
    username: DEMO_PROFILE.username,
    name: "The Octocat",
    bio: "Full-stack engineer crafting developer tools and interfaces.",
    location: "San Francisco, CA",
    blog: "github.blog",
    email: null,
  });
}

/** Deep-copy helper used by undo/redo history. */
export function cloneTheme(theme: ThemeDocument): ThemeDocument {
  return JSON.parse(JSON.stringify(theme)) as ThemeDocument;
}
