import { describe, expect, it } from "vitest";
import { CATEGORY_IDENTITIES, identityFor, missingCategories } from "@/lib/themes/identity";
import { TYPOGRAPHY_PAIRINGS } from "@/lib/themes/typography";

const CATEGORIES = [
  "anime", "creative", "cyberpunk", "dark", "gaming", "glassmorphism", "gradient",
  "light", "minimalist", "monochrome", "nature", "neon", "ocean", "professional",
  "retro", "space", "terminal",
];

describe("category identities", () => {
  it("covers all 17 built-in categories", () => {
    expect(CATEGORY_IDENTITIES).toHaveLength(17);
    expect(missingCategories(CATEGORIES)).toEqual([]);
  });

  it("references pairings that actually exist", () => {
    const ids = new Set(TYPOGRAPHY_PAIRINGS.map((p) => p.id));
    for (const identity of CATEGORY_IDENTITIES) {
      expect(ids.has(identity.pairing), `${identity.category} → ${identity.pairing}`).toBe(true);
    }
  });

  it("keeps motion within the range the quality score accepts", () => {
    for (const identity of CATEGORY_IDENTITIES) {
      expect(identity.durationMs).toBeGreaterThanOrEqual(120);
      expect(identity.durationMs).toBeLessThanOrEqual(1200);
      expect(identity.effects.length).toBeLessThanOrEqual(4);
      expect(identity.intensity).toBeGreaterThan(0);
      expect(identity.intensity).toBeLessThanOrEqual(100);
    }
  });

  it("falls back to a neutral identity for unknown categories", () => {
    expect(identityFor("steampunk").category).toBe("uncategorized");
    expect(identityFor("cyberpunk").pairing).toBe("rajdhani-exo");
  });
});
