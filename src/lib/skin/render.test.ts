import { describe, expect, it } from "vitest";
import { parseSkinConfig } from "@/lib/skin/schema";
import { renderReadme } from "@/lib/skin/render";

const profile = {
  username: "adadev",
  name: "Ada Lovelace",
  avatar: "https://avatars.githubusercontent.com/u/1?v=4",
  bio: "First programmer.",
  location: "London",
  blog: "ada.dev",
  email: "ada@example.dev",
};

function config(overrides: Record<string, unknown> = {}) {
  return parseSkinConfig({
    identity: {
      displayName: "Ada",
      headline: "Engineer",
      bio: "I write algorithms.",
      socials: [{ platform: "github", url: "https://github.com/adadev" }],
    },
    theme: { accent: "#7C5CFC", badge: "#3B82F6", background: "#09090B", text: "#A1A1AA" },
    widgets: {
      stats: { enabled: true, showIcons: true, includeAllCommits: true },
      languages: { enabled: true, layout: "compact", count: 8 },
      streak: { enabled: true },
      trophies: { enabled: false, columns: 6 },
      activity: { enabled: false, days: 30 },
      visitors: { enabled: true, label: "Profile views" },
      socialBadges: { enabled: true },
    },
    techStack: ["typescript", "react"],
    sections: [{ id: "projects", title: "Projects", body: "- engine", enabled: true }],
    customMarkdown: "## Notes\n\nHello.",
    ...overrides,
  });
}

describe("renderReadme", () => {
  it("renders the identity header, tech stack and custom sections", () => {
    const readme = renderReadme(config(), profile);

    expect(readme).toContain("# Hi, I'm Ada");
    expect(readme).toContain("I write algorithms.");
    expect(readme).toContain("## Projects");
    expect(readme).toContain("- engine");
    expect(readme).toContain("## Notes");
    expect(readme).toContain("TypeScript");
    expect(readme).toContain("react");
  });

  it("uses the GitHub username and skin colors in widget URLs", () => {
    const readme = renderReadme(config(), profile);

    expect(readme).toContain("github-readme-stats.vercel.app/api?username=adadev");
    expect(readme).toContain("title_color=7C5CFC");
    expect(readme).toContain("bg_color=09090B");
    expect(readme).toContain("streak-stats.demolab.com/?user=adadev");
    expect(readme).toContain("komarev.com/ghpvc/?username=adadev");
  });

  it("omits widgets that are disabled", () => {
    const readme = renderReadme(
      config({
        techStack: [],
        widgets: {
          stats: { enabled: false },
          languages: { enabled: false },
          streak: { enabled: false },
          trophies: { enabled: false },
          activity: { enabled: false },
          visitors: { enabled: false },
          socialBadges: { enabled: false },
        },
      }),
      profile,
    );

    expect(readme).not.toContain("github-readme-stats");
    expect(readme).not.toContain("streak-stats");
    expect(readme).not.toContain("komarev");
    expect(readme).not.toContain("img.shields.io");
  });

  it("renders social badges and a custom footer", () => {
    const readme = renderReadme(
      config({ footer: { enabled: true, text: "Crafted by Ada" } }),
      profile,
    );

    expect(readme).toContain("img.shields.io/badge/GitHub-3B82F6");
    expect(readme).toContain("Crafted by Ada");
  });
});
