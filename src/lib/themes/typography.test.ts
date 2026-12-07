import { describe, expect, it } from "vitest";
import {
  FONTS,
  TYPOGRAPHY_PAIRINGS,
  pairingCssVariables,
  pairingFonts,
  pairingFontsUrl,
} from "@/lib/themes/typography";

describe("typography pairings", () => {
  it("exposes 12 pairings with all four roles resolved", () => {
    expect(TYPOGRAPHY_PAIRINGS).toHaveLength(12);
    for (const pairing of TYPOGRAPHY_PAIRINGS) {
      for (const family of [pairing.display, pairing.heading, pairing.body, pairing.mono]) {
        expect(FONTS[family], `${pairing.id} → ${family}`).toBeDefined();
      }
    }
  });

  it("deduplicates fonts so a pairing never loads a family twice", () => {
    const pairing = TYPOGRAPHY_PAIRINGS.find((p) => p.id === "geist-mono")!;
    const families = pairingFonts(pairing).map((f) => f.family);
    expect(families).toEqual(["Geist", "Geist Mono"]);
  });

  it("builds one Google Fonts URL restricted to used families and weights", () => {
    const pairing = TYPOGRAPHY_PAIRINGS.find((p) => p.id === "playfair-manrope")!;
    const url = pairingFontsUrl(pairing);
    expect(url.startsWith("https://fonts.googleapis.com/css2?")).toBe(true);
    expect(url).toContain("Playfair+Display:wght@400;600;800");
    expect(url).toContain("display=swap");
    expect(url).toContain("subset=latin,latin-ext");
    expect(url).not.toContain("Unbounded");
  });

  it("keeps an escape-safe fallback stack in the generated variables", () => {
    const pairing = TYPOGRAPHY_PAIRINGS.find((p) => p.id === "sora-plex")!;
    const css = pairingCssVariables(pairing);
    expect(css).toContain("--font-mono: IBM Plex Mono, ui-monospace");
    expect(css).not.toContain("!important");
  });
});
