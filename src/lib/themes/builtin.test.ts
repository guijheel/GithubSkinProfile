import { describe, expect, it } from "vitest";
import { BUILTIN_THEMES, BUILTIN_THEME_COUNT, getBuiltinTheme } from "@/lib/themes/builtin";
import { parseThemeDocument } from "@/lib/themes/schema";
import { THEME_COMPOSITIONS } from "@/lib/themes/catalog";
import { THREE_D_THEME_SEEDS } from "@/lib/themes/three-d";

describe("built-in theme library", () => {
  it("ships at least 40 themes with unique slugs", () => {
    expect(BUILTIN_THEME_COUNT).toBeGreaterThanOrEqual(40);
    const slugs = new Set(BUILTIN_THEMES.map((theme) => theme.slug));
    expect(slugs.size).toBe(BUILTIN_THEMES.length);
  });

  it("keeps every document valid against the current schema", () => {
    for (const entry of BUILTIN_THEMES) {
      const parsed = parseThemeDocument(entry.theme);
      expect(parsed.ok).toBe(true);
    }
  });

  it("uses every composition at least once, so the library is structural", () => {
    const used = new Set(BUILTIN_THEMES.map((entry) => entry.theme.layout.composition));
    for (const composition of THEME_COMPOSITIONS) {
      expect(used.has(composition.id)).toBe(true);
    }
  });

  it("adds ten 3D themes per universe", () => {
    expect(THREE_D_THEME_SEEDS).toHaveLength(50);
    expect(BUILTIN_THEME_COUNT).toBe(101);
    for (const composition of ["cyber-city", "orbit", "glass-depth", "chrome", "island"]) {
      const count = THREE_D_THEME_SEEDS.filter(
        (seed) => seed.composition === composition,
      ).length;
      expect(count, composition).toBe(10);
    }
  });

  it("does not repeat the same palette twice", () => {
    const signatures = BUILTIN_THEMES.map((entry) => {
      const { colors } = entry.theme;
      return `${colors.background}|${colors.primary}|${colors.secondary}|${colors.accent}`;
    });
    expect(new Set(signatures).size).toBe(signatures.length);
  });

  it("exposes built-ins by slug", () => {
    expect(getBuiltinTheme("cyberpunk-neon")?.theme.name).toBe("Cyberpunk Neon");
    expect(getBuiltinTheme("nope")).toBeUndefined();
  });
});
