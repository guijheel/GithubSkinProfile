import { describe, expect, it } from "vitest";
import { defaultThemeDocument, parseThemeDocument } from "@/lib/themes/schema";
import {
  animationSummary,
  buildAnimationCss,
  buildPreviewCss,
  resolveAnimations,
} from "@/lib/themes/animations";

function themeWith(animations: unknown) {
  const parsed = parseThemeDocument({
    ...defaultThemeDocument,
    animations,
  });
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.theme;
}

describe("animation engine", () => {
  it("emits nothing for the none preset", () => {
    const resolved = resolveAnimations(themeWith({ preset: "none" }));
    expect(resolved.active).toBe(false);
    expect(buildAnimationCss(resolved)).toContain("Animation pack: none");
    expect(buildPreviewCss(resolved)).toBe("");
  });

  it("resolves the entrance from the preset when set to auto", () => {
    const resolved = resolveAnimations(themeWith({ preset: "cinematic" }));
    expect(resolved.entrance).toBe("blur-reveal");
    expect(resolved.background).toBe("aurora");
    expect(resolved.effects).toEqual(["parallax", "shimmer"]);
  });

  it("generates keyframes, background layers and a reduced-motion guard", () => {
    const resolved = resolveAnimations(
      themeWith({
        preset: "extreme",
        effects: ["glitch", "scanlines", "neon-glow"],
        background: "matrix-rain",
      }),
    );
    const css = buildAnimationCss(resolved);
    expect(css).toContain("@keyframes gss-fade-in");
    expect(css).toContain("body.fx-scanlines::after");
    expect(css).toContain("gss-glitch");
    expect(css).toContain("body.bg-matrix-rain::before");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).not.toContain("<script");
    expect(css).not.toContain("cursor:");
  });

  it("turns timeline entries into per-zone rules", () => {
    const resolved = resolveAnimations(
      themeWith({
        preset: "smooth",
        timeline: [
          { target: "hero", animation: "fade-down", startMs: 100, durationMs: 500 },
          { target: "cards", animation: "zoom-in", startMs: 400, durationMs: 800 },
        ],
      }),
    );
    const css = buildAnimationCss(resolved);
    expect(css).toContain('[data-timeline="hero"]');
    expect(css).toContain("gss-fade-down 500ms");
    expect(css).toContain('[data-timeline="cards"]');
    expect(css).toContain("gss-zoom-in 800ms");
  });

  it("describes the resolved pack for badges", () => {
    const summary = animationSummary(
      resolveAnimations(themeWith({ preset: "dynamic", effects: ["shimmer"] })),
    );
    expect(summary.preset).toBe("dynamic");
    expect(summary.effects).toContain("Shimmer");
    expect(summary.background).toBe("Moving grid");
  });
});
