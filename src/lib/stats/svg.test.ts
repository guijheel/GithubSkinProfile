import { describe, expect, it } from "vitest";
import { renderLanguagesCard, renderStatsCard } from "@/lib/stats/svg";

describe("renderStatsCard", () => {
  it("renders a self-contained svg with the username and values", () => {
    const svg = renderStatsCard({
      username: "adadev",
      items: [
        { label: "Stars", value: 42 },
        { label: "Repos", value: 7 },
      ],
      theme: { accent: "#FBBF24" },
    });
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("adadev");
    expect(svg).toContain("42");
    expect(svg).toContain("#FBBF24");
    expect(svg).not.toContain("<script");
  });

  it("escapes user-controlled text", () => {
    const svg = renderStatsCard({
      username: '<img onerror="x">',
      items: [{ label: "Stars", value: 1 }],
    });
    expect(svg).not.toContain("<img");
    expect(svg).toContain("&lt;img");
  });

  it("falls back to the default palette for unsafe theme colours", () => {
    const svg = renderStatsCard({
      username: "adadev",
      items: [{ label: "Stars", value: 1 }],
      theme: { background: 'red" onload="x' },
    });
    expect(svg).toContain('fill="#0D1117"');
    expect(svg).not.toContain("onload");
  });
});

describe("renderLanguagesCard", () => {
  it("clamps percentages and keeps bars inside the card", () => {
    const svg = renderLanguagesCard({
      username: "adadev",
      languages: [
        { name: "TypeScript", percent: 140, color: "#3178C6" },
        { name: "CSS", percent: -5, color: "#563D7C" },
      ],
    });
    expect(svg).toContain("100.0%");
    expect(svg).toContain("0.0%");
    expect(svg).toContain("TypeScript");
  });

  it("renders an explicit empty state", () => {
    const svg = renderLanguagesCard({ username: "adadev", languages: [] });
    expect(svg).toContain("No public repository language data.");
  });
});
