import { describe, expect, it } from "vitest";
import { DESIGN_TOKENS_VERSION, toDesignTokens, tokensToCss } from "@/lib/themes/tokens";
import { defaultThemeDocument, parseThemeDocument } from "@/lib/themes/schema";

describe("design tokens", () => {
  it("projects the theme into a versioned token set", () => {
    const tokens = toDesignTokens(defaultThemeDocument, "2026-01-01T00:00:00.000Z");

    expect(tokens.$schema).toBe("gitskin.design-tokens");
    expect(tokens.version).toBe(DESIGN_TOKENS_VERSION);
    expect(tokens.generatedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(tokens.color.primary).toBe(defaultThemeDocument.colors.primary);
    expect(tokens.gradient.from).toBe(defaultThemeDocument.colors.gradientFrom);
    expect(tokens.typography.bodySize).toBe(defaultThemeDocument.typography.bodySize);
    expect(tokens.spacing.base).toBe(defaultThemeDocument.components.spacing);
    expect(tokens.motion.effects).toEqual(defaultThemeDocument.animations.effects);
  });

  it("keeps the source document untouched and copies arrays", () => {
    const parsed = parseThemeDocument({
      ...defaultThemeDocument,
      animations: { preset: "cinematic", effects: ["scanlines"] },
    });
    if (!parsed.ok) throw new Error(parsed.error);

    const tokens = toDesignTokens(parsed.theme, "2026-01-01T00:00:00.000Z");
    tokens.motion.effects.push("mutated");

    expect(parsed.theme.animations.effects).toEqual(["scanlines"]);
  });

  it("emits CSS custom properties", () => {
    const tokens = toDesignTokens(defaultThemeDocument, "2026-01-01T00:00:00.000Z");
    const css = tokensToCss(tokens);

    expect(css).toContain(`--color-primary: ${defaultThemeDocument.colors.primary};`);
    expect(css).toContain("--radius:");
    expect(css.startsWith(":root {")).toBe(true);
  });
});
