import { describe, expect, it } from "vitest";
import { renderReadme } from "@/lib/skin/render";
import { defaultSkinConfig, parseSkinConfig } from "@/lib/skin/schema";
import { applyThemeToSkinConfig } from "@/lib/themes/apply";
import { parseThemeDocument } from "@/lib/themes/schema";

const profile = {
  username: "octocat",
  name: "Octo Cat",
  avatar: "https://avatars.githubusercontent.com/u/1",
  bio: "Engineer",
  location: "Paris",
  blog: "",
  email: "",
};

const base = parseSkinConfig({
  ...defaultSkinConfig,
  identity: { ...defaultSkinConfig.identity, headline: "Builder" },
  about: { enabled: true, title: "About me", body: "Hello" },
  techStack: ["typescript"],
  footer: { enabled: true, text: "Bye" },
});

describe("layout-driven README", () => {
  it("renders legacy skins in the historical order", () => {
    const readme = renderReadme(base, profile);
    const positions = ["# Hi, I'm Octo Cat", "## About me", "## Tech Stack", "GitHub stats", "Bye"].map(
      (needle) => readme.indexOf(needle),
    );
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("follows the order of the layout blocks", () => {
    const config = parseSkinConfig({
      ...base,
      layout: [
        { id: "a", kind: "text", title: "First", body: "one" },
        { id: "b", kind: "header" },
        { id: "c", kind: "divider", variant: "line" },
        { id: "d", kind: "text", title: "Second", body: "two" },
      ],
    });
    const readme = renderReadme(config, profile);

    expect(readme.indexOf("## First")).toBeLessThan(readme.indexOf("# Hi, I'm Octo Cat"));
    expect(readme.indexOf("# Hi, I'm Octo Cat")).toBeLessThan(readme.indexOf("## Second"));
    expect(readme).toContain("---");
    // The divider block replaces the theme divider between its neighbours.
    expect(readme).not.toContain("<div align=\"center\">• • •</div>");
  });

  it("hides disabled blocks and duplicates content blocks", () => {
    const hidden = parseSkinConfig({
      ...base,
      layout: [
        { id: "a", kind: "text", title: "Visible", body: "here" },
        { id: "b", kind: "text", title: "Hidden", body: "gone", enabled: false },
      ],
    });
    expect(renderReadme(hidden, profile)).toContain("## Visible");
    expect(renderReadme(hidden, profile)).not.toContain("## Hidden");

    const duplicated = parseSkinConfig({
      ...base,
      layout: [
        { id: "a", kind: "text", title: "Skill", body: "x" },
        { id: "a-copy", kind: "text", title: "Skill", body: "x" },
      ],
    });
    expect(renderReadme(duplicated, profile).match(/## Skill/g)).toHaveLength(2);
  });

  it("renders skills, repositories, badges, banners and dividers", () => {
    const config = parseSkinConfig({
      ...base,
      layout: [
        { id: "s", kind: "skills", title: "Skills", items: [{ name: "TypeScript", level: 5 }] },
        { id: "r", kind: "repos", title: "Pinned", repos: ["skin-studio"] },
        { id: "b", kind: "badges", title: "Badges", items: [{ label: "build", message: "passing", color: "22C55E" }] },
        {
          id: "c",
          kind: "banner",
          url: "https://example.com/banner.png",
          alt: "Banner",
          height: 120,
        },
        { id: "d", kind: "divider", variant: "animated" },
      ],
    });
    const readme = renderReadme(config, profile);

    expect(readme).toContain("TypeScript-5%2F5");
    expect(readme).toContain("https://github.com/octocat/skin-studio");
    expect(readme).toContain("<strong>skin-studio</strong>");
    expect(readme).toContain("build-passing-22C55E");
    expect(readme).toContain("https://example.com/banner.png");
    expect(readme).toContain("animation=twinkling");
  });

  it("renders tag-mode skills and a GitHub-compatible grid", () => {
    const config = parseSkinConfig({
      ...base,
      layout: [
        {
          id: "s",
          kind: "skills",
          title: "Skills",
          mode: "tags",
          items: [{ name: "TypeScript", level: 5 }],
        },
        {
          id: "g",
          kind: "grid",
          title: "Projects",
          columns: 2,
          tiles: [
            { image: "https://example.com/a.png", title: "Alpha", href: "https://alpha.test" },
            { image: "https://example.com/b.png", title: "Beta", href: "" },
            { image: "", title: "Gamma", href: "https://gamma.test" },
          ],
        },
      ],
    });
    const readme = renderReadme(config, profile);

    expect(readme).toContain("TypeScript-7C5CFC?style=flat-square");
    expect(readme).not.toContain("TypeScript-5%2F5");
    expect(readme).toContain("## Projects");
    expect(readme).toContain("<table>");
    expect(readme).toContain('href="https://alpha.test/"');
    expect(readme).toContain("https://example.com/b.png");
    // Third tile starts a second row, padded to two columns.
    expect(readme.match(/<tr>/g)).toHaveLength(2);
    expect(readme).toContain("<td></td>");
  });

  it("refuses insecure banner URLs and unsafe repository names", () => {
    const unsafe = parseSkinConfig({
      ...base,
      layout: [
        { id: "c", kind: "banner", url: "http://example.com/b.png", alt: "", height: 100 },
        { id: "r", kind: "repos", title: "Pinned", repos: ["ok", "bad/repo/../../x?"] },
      ],
    });
    const readme = renderReadme(unsafe, profile);

    expect(readme).not.toContain("http://example.com/b.png");
    expect(readme).toContain("https://github.com/octocat/ok");
    expect(readme).not.toContain("bad/repo");
  });

  it("keeps the layout when a theme is applied", () => {
    const config = parseSkinConfig({
      ...base,
      layout: [
        { id: "t", kind: "text", title: "Experience", body: "Kept" },
        { id: "s", kind: "skills", title: "Skills", items: [{ name: "Rust", level: 4 }] },
      ],
    });
    const parsed = parseThemeDocument({
      name: "Ocean",
      colors: { primary: "#38BDF8", background: "#0B1220" },
    });
    if (!parsed.ok) throw new Error(parsed.error);

    const applied = applyThemeToSkinConfig(config, parsed.theme);

    expect(applied.layout).toEqual(config.layout);
    expect(applied.identity).toEqual(config.identity);
    expect(applied.theme.accent).toBe("#38BDF8");
    expect(renderReadme(applied, profile)).toContain("## Experience");
  });
});
