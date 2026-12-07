import { describe, expect, it } from "vitest";
import { contrastRatio, scoreTemplate, type QualityInput } from "@/lib/themes/quality";

const base: QualityInput = {
  palette: { background: "#0D1117", surface: "#161B22", text: "#F0F6FC", muted: "#8B949E", accent: "#58A6FF", border: "#30363D" },
  fonts: ["Space Grotesk", "Inter"],
  headingSize: 32,
  bodySize: 16,
  lineHeight: 1.6,
  letterSpacing: 0,
  hasComposition: true,
  motionPreset: "smooth",
  motionDurationMs: 500,
  motionEffectCount: 2,
  background: "none",
  css: "@media (max-width: 900px){a{color:red}}@media (min-width: 1200px){b{color:blue}}h1{font-size:clamp(1rem,2vw,2rem)}@keyframes gss-x{from{transform:none}}@media (prefers-reduced-motion: reduce){.gss-enter{animation:none}}",
  readme: "# Hi\n\n![stats](https://example.com/a.svg)",
};

describe("contrastRatio", () => {
  it("computes WCAG contrast and rejects non-hex colours", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 0);
    expect(contrastRatio("red", "#fff")).toBeNull();
  });
});

describe("scoreTemplate", () => {
  it("awards every point to a compliant theme", () => {
    const report = scoreTemplate(base);
    expect(report.grade).toBe("excellent");
    expect(report.score).toBe(report.maxScore);
    expect(report.categories.typography.score).toBe(report.categories.typography.max);
  });

  it("lists the failing checks instead of only lowering the score", () => {
    const report = scoreTemplate({
      ...base,
      readme: "<script>alert(1)</script>",
      motionDurationMs: 5000,
      motionEffectCount: 9,
    });
    const failed = report.checks.filter((c) => !c.passed).map((c) => c.id);
    expect(failed).toContain("readme-no-script");
    expect(failed).toContain("duration");
    expect(report.grade).not.toBe("excellent");
    expect(report.score).toBe(report.maxScore - 13);
  });

  it("never exceeds the declared maximum", () => {
    const report = scoreTemplate({ ...base, readme: undefined });
    expect(report.score).toBeLessThanOrEqual(100);
  });
});
