import { describe, expect, it } from "vitest";
import {
  PAGES_ONLY_COMPOSITIONS,
  compatibilityLabel,
  templateCompatibility,
} from "@/lib/themes/compatibility";
import { BUILTIN_THEMES } from "@/lib/themes/builtin";
import { defaultThemeDocument } from "@/lib/themes/schema";

function builtin(slug: string) {
  const entry = BUILTIN_THEMES.find((theme) => theme.slug === slug);
  if (!entry) throw new Error(`Missing built-in theme ${slug}`);
  return entry.theme;
}

describe("template compatibility checker", () => {
  it("marks every 3D signature as Pages-only", () => {
    const cases = [
      ["cyberpunk-neon", "cyber-city"],
      ["space-explorer", "orbit"],
      ["frosted-glass", "glass-depth"],
      ["liquid-chrome", "chrome"],
      ["digital-island", "island"],
    ] as const;

    for (const [slug, composition] of cases) {
      const compatibility = templateCompatibility(builtin(slug));
      expect(compatibility.composition).toBe(composition);
      expect(compatibility.pagesOnly).toBe(true);
      expect(compatibility.headline).toContain("Pages only");
      expect(compatibility.readmeFallback).toContain("Pages");
    }
  });

  it("exposes the five Pages-only compositions", () => {
    expect([...PAGES_ONLY_COMPOSITIONS]).toEqual([
      "cyber-city",
      "orbit",
      "glass-depth",
      "chrome",
      "island",
    ]);
  });

  it("never claims CSS 3D or custom JavaScript renders in a README", () => {
    for (const entry of BUILTIN_THEMES) {
      const compatibility = templateCompatibility(entry.theme);
      const css3d = compatibility.rows.find((row) => row.id === "css-3d");
      const js = compatibility.rows.find((row) => row.id === "custom-js");
      expect(css3d?.readme, entry.slug).not.toBe("yes");
      expect(js?.readme, entry.slug).toBe("no");
      expect(js?.pages, entry.slug).toBe("no");
    }
  });

  it("does not advertise WebGL", () => {
    for (const entry of BUILTIN_THEMES) {
      const compatibility = templateCompatibility(entry.theme);
      const webgl = compatibility.rows.find((row) => row.id === "webgl");
      expect(webgl?.pages, entry.slug).toBe("no");
    }
  });

  it("keeps a non-3D composition README-safe", () => {
    const compatibility = templateCompatibility(defaultThemeDocument);
    expect(compatibility.pagesOnly).toBe(false);
    expect(compatibility.headline).toContain("README-safe");
    const css3d = compatibility.rows.find((row) => row.id === "css-3d");
    const images = compatibility.rows.find((row) => row.id === "images");
    expect(css3d?.pages).toBe("no");
    expect(images?.readme).toBe("yes");
  });

  it("reports every matrix cell with a readable label", () => {
    const compatibility = templateCompatibility(builtin("digital-island"));
    expect(compatibility.rows).toHaveLength(10);
    for (const row of compatibility.rows) {
      expect(compatibilityLabel(row.readme)).toBeTruthy();
      expect(compatibilityLabel(row.pages)).toBeTruthy();
    }
  });
});
