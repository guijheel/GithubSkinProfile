import type { ThemeDocument } from "@/lib/themes/schema";

/**
 * Design tokens extracted from a theme document.
 *
 * Tokens are a flat, versioned projection of the theme: a design tool, a CSS
 * layer or a future export can consume them without knowing the theme format.
 * Bumping DESIGN_TOKENS_VERSION is a breaking change; consumers should check
 * `version` before reading.
 */
export const DESIGN_TOKENS_VERSION = 1 as const;

export type DesignTokens = {
  $schema: "gitskin.design-tokens";
  version: typeof DESIGN_TOKENS_VERSION;
  name: string;
  generatedAt: string;
  color: Record<
    | "background"
    | "surface"
    | "card"
    | "primary"
    | "secondary"
    | "accent"
    | "text"
    | "muted"
    | "border"
    | "link"
    | "button"
    | "buttonText"
    | "badge",
    string
  >;
  gradient: { from: string; to: string };
  typography: {
    fontFamily: string;
    headingSize: number;
    bodySize: number;
    headingWeight: number;
    bodyWeight: number;
    letterSpacing: number;
    lineHeight: number;
  };
  spacing: { base: number };
  radius: { base: number };
  border: { width: number; enabled: boolean };
  shadow: { enabled: boolean };
  motion: { preset: string; effects: string[]; background: string; trigger: string };
  components: {
    cards: string;
    buttons: string;
    badges: string;
    divider: string;
  };
};

export function toDesignTokens(
  document: ThemeDocument,
  generatedAt: string = new Date().toISOString(),
): DesignTokens {
  const { colors, components, typography, animations } = document;

  return {
    $schema: "gitskin.design-tokens",
    version: DESIGN_TOKENS_VERSION,
    name: document.name,
    generatedAt,
    color: {
      background: colors.background,
      surface: colors.surface,
      card: colors.card,
      primary: colors.primary,
      secondary: colors.secondary,
      accent: colors.accent,
      text: colors.text,
      muted: colors.muted,
      border: colors.border,
      link: colors.link,
      button: colors.button,
      buttonText: colors.buttonText,
      badge: colors.badge,
    },
    gradient: { from: colors.gradientFrom, to: colors.gradientTo },
    typography: {
      fontFamily: typography.fontFamily,
      headingSize: typography.headingSize,
      bodySize: typography.bodySize,
      headingWeight: typography.headingWeight,
      bodyWeight: typography.bodyWeight,
      letterSpacing: typography.letterSpacing,
      lineHeight: typography.lineHeight,
    },
    spacing: { base: components.spacing },
    radius: { base: components.borderRadius },
    border: { width: components.borderWidth, enabled: components.borders },
    shadow: { enabled: components.shadows },
    motion: {
      preset: animations.preset,
      effects: [...animations.effects],
      background: animations.background,
      trigger: animations.trigger,
    },
    components: {
      cards: components.cards,
      buttons: components.buttons,
      badges: components.badges,
      divider: components.divider,
    },
  };
}

/** CSS custom properties for the tokens, ready to paste into a style sheet. */
export function tokensToCss(tokens: DesignTokens): string {
  return [
    ":root {",
    ...Object.entries(tokens.color).map(([key, value]) => `  --color-${key}: ${value};`),
    `  --gradient-from: ${tokens.gradient.from};`,
    `  --gradient-to: ${tokens.gradient.to};`,
    `  --font-family: ${tokens.typography.fontFamily};`,
    `  --font-size-heading: ${tokens.typography.headingSize}px;`,
    `  --font-size-body: ${tokens.typography.bodySize}px;`,
    `  --spacing: ${tokens.spacing.base}px;`,
    `  --radius: ${tokens.radius.base}px;`,
    `  --border-width: ${tokens.border.enabled ? tokens.border.width : 0}px;`,
    "}",
  ].join("\n");
}
