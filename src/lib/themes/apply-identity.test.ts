import { describe, expect, it } from "vitest";
import { applyIdentity, identityFontFamily, type IdentityTarget } from "@/lib/themes/apply-identity";
import { identityFor } from "@/lib/themes/identity";

const theme: IdentityTarget & {
  name: string;
  layout: { composition: string };
  palette: { background: string; text: string };
} = {
  name: "Midnight Purple",
  layout: { composition: "poster" },
  palette: { background: "#0D1117", text: "#F0F6FC" },
  typography: { fontFamily: "Inter", headingSize: 30, bodySize: 15 },
  animations: { preset: "smooth", effects: [], background: "none", intensity: 30 },
};

describe("applyIdentity", () => {
  it("keeps palette, composition and name untouched", () => {
    const next = applyIdentity(theme, "cyberpunk");
    expect(next.palette).toEqual(theme.palette);
    expect(next.layout).toEqual(theme.layout);
    expect(next.name).toBe(theme.name);
  });

  it("derives typography and motion from the category", () => {
    const next = applyIdentity(theme, "cyberpunk");
    expect(next.typography?.fontFamily).toBe("Rajdhani");
    expect(next.animations?.durationMs).toBe(320);
    expect(next.animations?.effects).toEqual(["glitch", "scanlines"]);
    expect(next.animations?.interactions).toEqual(["hover-glow"]);
  });

  it("does not mutate the source theme", () => {
    applyIdentity(theme, "space");
    expect(theme.typography?.fontFamily).toBe("Inter");
    expect(theme.animations?.effects).toEqual([]);
  });

  it("preserves explicit choices when asked to", () => {
    const next = applyIdentity(theme, "space", { respectExisting: true });
    expect(next.typography?.fontFamily).toBe("Inter");
  });

  it("maps every pairing to an existing font family", () => {
    for (const identity of [identityFor("minimalist"), identityFor("anime"), identityFor("nope")]) {
      expect(identityFontFamily(identity)).toBeTruthy();
    }
  });
});
