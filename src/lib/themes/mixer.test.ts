import { describe, expect, it } from "vitest";
import { getBuiltinTheme } from "@/lib/themes/builtin";
import { mixTheme, randomMixIds, MIX_PALETTES } from "@/lib/themes/mixer";
import { parseThemeDocument, relativeLuminance } from "@/lib/themes/schema";

const base = getBuiltinTheme("cyberpunk-neon")!.theme;

describe("theme mixer", () => {
  it("layers a palette and a component style onto the base", () => {
    const result = mixTheme({ base, paletteId: "aurora", styleId: "glass" });
    expect(result.theme.colors.primary).toBe("#2DD4BF");
    expect(result.theme.components.cards).toBe("glass");
    expect(result.theme.components.shadows).toBe(true);
    expect(result.theme.layout.composition).toBe(base.layout.composition);
    expect(result.theme.name).toContain("Aurora");
    expect(result.notes.length).toBeGreaterThan(0);
  });

  it("never mutates the base theme", () => {
    const before = JSON.stringify(base);
    mixTheme({ base, paletteId: "ocean", styleId: "brutalist", motionId: "extreme" });
    expect(JSON.stringify(base)).toBe(before);
  });

  it("falls back to a dark-safe background for light palettes", () => {
    const light = MIX_PALETTES.find((palette) => palette.id === "paper")!;
    expect(relativeLuminance(light.colors.background)).toBeGreaterThan(0.45);
    const result = mixTheme({
      base,
      paletteId: "paper",
      backgroundId: "starfield",
      motionId: "smooth",
    });
    expect(result.theme.animations.background).toBe("animated-gradient");
    expect(result.notes.join(" ")).toMatch(/dark canvas/i);
  });

  it("clears effects, timeline and background when motion is none", () => {
    const result = mixTheme({
      base,
      paletteId: "cyber",
      styleId: "glass",
      backgroundId: "aurora",
      motionId: "none",
    });
    expect(result.theme.animations.preset).toBe("none");
    expect(result.theme.animations.effects).toEqual([]);
    expect(result.theme.animations.background).toBe("none");
    expect(result.theme.animations.timeline).toEqual([]);
  });

  it("drops neon glow on light palettes", () => {
    const result = mixTheme({ base, paletteId: "ice", motionId: "extreme" });
    expect(result.theme.animations.effects).not.toContain("neon-glow");
    expect(result.notes.join(" ")).toMatch(/neon glow removed/i);
  });

  it("always returns a document that parses", () => {
    for (const palette of MIX_PALETTES) {
      const result = mixTheme({ base, paletteId: palette.id, styleId: "neumorph" });
      expect(parseThemeDocument(result.theme).ok).toBe(true);
    }
  });

  it("random mixes pick valid ids", () => {
    const ids = randomMixIds(() => 0.42);
    expect(MIX_PALETTES.some((palette) => palette.id === ids.paletteId)).toBe(true);
    expect(typeof ids.backgroundId).toBe("string");
  });
});
