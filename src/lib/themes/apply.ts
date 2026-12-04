import type { SkinConfig, SkinTheme } from "@/lib/skin/schema";
import { isLightTheme, type ThemeDocument } from "@/lib/themes/schema";

/**
 * Presentation extracted from a theme. This is the only part of a theme that
 * can touch an existing skin: colors, divider, and the header artwork.
 * Content (identity, about, sections, tech stack, widgets, footer, markdown)
 * always belongs to the profile and is never rewritten here.
 */
export type ThemePresentation = {
  theme: SkinTheme;
  header: {
    variant: SkinConfig["header"]["variant"];
    bannerUrl: string;
  };
};

export function themeHeaderVariant(
  theme: ThemeDocument,
): SkinConfig["header"]["variant"] {
  switch (theme.banner.variant) {
    case "waving":
      return "banner";
    case "typing":
      return "typing";
    case "image":
      return theme.banner.imageUrl ? "banner" : "gradient";
    case "minimal":
      return "minimal";
    default:
      return "gradient";
  }
}

export function themePresentation(theme: ThemeDocument): ThemePresentation {
  const light = isLightTheme(theme);
  return {
    theme: {
      mode: light ? "light" : "dark",
      accent: theme.colors.primary,
      title: theme.colors.text,
      text: theme.colors.muted,
      badge: theme.colors.badge,
      background: theme.colors.background,
      border: theme.colors.border,
      divider: theme.components.divider,
    },
    header: {
      variant: themeHeaderVariant(theme),
      bannerUrl: theme.banner.imageUrl,
    },
  };
}

/**
 * Applies a theme as a presentation layer on top of an existing skin.
 * Texts, sections, widgets and any custom content are preserved byte for byte.
 */
export function applyThemeToSkinConfig(
  config: SkinConfig,
  theme: ThemeDocument,
): SkinConfig {
  const presentation = themePresentation(theme);
  return {
    ...config,
    theme: presentation.theme,
    header: {
      ...config.header,
      variant: presentation.header.variant,
      // Keep a custom banner when the theme does not ship its own artwork.
      bannerUrl: presentation.header.bannerUrl || config.header.bannerUrl,
    },
  };
}

