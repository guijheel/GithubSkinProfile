import { describe, expect, it } from "vitest";
import { defaultThemeDocument, parseThemeDocument } from "@/lib/themes/schema";
import { THEME_SITE_CSP } from "@/lib/csp";
import { buildThemeSite } from "@/lib/themes/site";
import { BUILTIN_THEMES } from "@/lib/themes/builtin";

describe("static theme site", () => {
  it("produces a dependency-free HTML/CSS page", () => {
    const site = buildThemeSite(defaultThemeDocument, {
      name: "Midnight Purple",
      description: "A premium theme",
      author: "Ada",
    });
    expect(site.html).toContain("<!doctype html>");
    expect(site.html).toContain("Midnight Purple");
    expect(site.html).toContain('href="styles.css"');
    expect(site.html).not.toContain("<script");
    expect(site.css).toContain(`--primary: ${defaultThemeDocument.colors.primary}`);
    expect(site.css).toContain("@media (max-width: 640px)");
  });

  it("renders a different structure per composition", () => {
    const build = (composition: string) => {
      const parsed = parseThemeDocument({
        ...defaultThemeDocument,
        layout: { composition },
      });
      if (!parsed.ok) throw new Error(parsed.error);
      return buildThemeSite(parsed.theme, {
        name: "Structure test",
        description: "",
        author: "Ada",
      });
    };

    const bento = build("bento");
    const terminal = build("terminal");
    const timeline = build("timeline");

    expect(bento.html).toContain('class="bento"');
    expect(bento.html).toContain("tile-hero");
    expect(terminal.html).toContain("terminal-window");
    expect(terminal.html).toContain('class="prompt"');
    expect(timeline.html).toContain("timeline-rail");
    expect(bento.html).not.toBe(terminal.html);
    expect(bento.css).not.toBe(terminal.css);
  });

  it("renders each 3D universe as decorative CSS, not script", () => {
    const build = (composition: string) => {
      const parsed = parseThemeDocument({
        ...defaultThemeDocument,
        layout: { composition },
      });
      if (!parsed.ok) throw new Error(parsed.error);
      return buildThemeSite(parsed.theme, {
        name: "3D scene",
        description: "",
        author: "Ada",
      });
    };

    const scenes = [
      ["cyber-city", "cyber-scene", "cyber-buildings"],
      ["orbit", "orbit-scene", "orbit-ring"],
      ["glass-depth", "glass-stage", "glass-hero"],
      ["chrome", "chrome-stage", "chrome-blob"],
      ["island", "island-scene", "island-land"],
    ] as const;

    for (const [composition, sceneClass, detailClass] of scenes) {
      const site = build(composition);
      expect(site.html, composition).toContain(sceneClass);
      expect(site.html, composition).toContain(detailClass);
      expect(site.html, composition).toContain('aria-hidden="true"');
      expect(site.html, composition).not.toContain("<script");
      expect(site.css, composition).toContain(`.${sceneClass}`);
    }
  });

  it("includes the animation layer and a standalone document", () => {
    const parsed = parseThemeDocument({
      ...defaultThemeDocument,
      animations: { preset: "cinematic", effects: ["scanlines"], background: "aurora" },
    });
    if (!parsed.ok) throw new Error(parsed.error);
    const site = buildThemeSite(parsed.theme, { name: "Motion", description: "", author: "Ada" });
    expect(site.css).toContain("Animation engine");
    expect(site.css).toContain("body.fx-scanlines::after");
    expect(site.css).toContain("body.bg-aurora::before");
    expect(site.html).toContain('class="fx-scanlines bg-aurora');
    expect(site.standalone).toContain("<style>");
    expect(site.standalone).not.toContain('href="styles.css"');
    expect(site.standalone).not.toContain("<script");
  });

  it("emits balanced markup for every built-in composition", () => {
    for (const entry of BUILTIN_THEMES) {
      const site = buildThemeSite(entry.theme, {
        name: entry.theme.name,
        description: entry.theme.description,
        author: "GitHub Skin Studio",
      });
      const count = (pattern: RegExp) => (site.html.match(pattern) ?? []).length;
      expect(count(/<div\b/g), entry.slug).toBe(count(/<\/div>/g));
      expect(count(/<section\b/g), entry.slug).toBe(count(/<\/section>/g));
      expect(count(/<aside\b/g), entry.slug).toBe(count(/<\/aside>/g));
      expect(site.html).not.toContain("<script");
      expect(site.css).not.toContain("<script");
    }
  });

  it("puts the strict theme policy first in <head>", () => {
    const site = buildThemeSite(defaultThemeDocument, {
      name: "CSP",
      description: "",
      author: "Ada",
    });
    const head = site.html.slice(site.html.indexOf("<head>"), site.html.indexOf("</head>"));
    expect(head.startsWith('<head>\n  <meta http-equiv="Content-Security-Policy"')).toBe(true);
    expect(head).toContain(THEME_SITE_CSP);
    expect(head.indexOf("Content-Security-Policy")).toBeLessThan(head.indexOf("<meta charset"));
    expect(site.standalone).toContain("Content-Security-Policy");
  });

  it("neutralizes a banner image that tries to escape the style attribute", () => {
    const parsed = parseThemeDocument({
      ...defaultThemeDocument,
      banner: {
        variant: "image",
        imageUrl: 'https://example.com/a.png\";background:red;x:"',
      },
    });
    if (!parsed.ok) throw new Error(parsed.error);
    const site = buildThemeSite(parsed.theme, { name: "Banner", description: "", author: "Ada" });

    expect(site.html).not.toContain('";background:red');
    expect(site.html).toContain(
      "url(&quot;https://example.com/a.png%22;background:red;x:%22&quot;)",
    );
    expect(site.html).not.toContain("<script");
  });

  it("rejects documents that carry markup or insecure URLs", () => {
    const base = defaultThemeDocument;
    expect(parseThemeDocument({ ...base, name: "<script>alert(1)</script>" }).ok).toBe(false);
    expect(parseThemeDocument({ ...base, description: "javascript:alert(1)" }).ok).toBe(false);
    expect(
      parseThemeDocument({ ...base, banner: { variant: "image", imageUrl: "http://a.test/b.png" } }).ok,
    ).toBe(false);
    expect(
      parseThemeDocument({
        ...base,
        banner: { variant: "image", imageUrl: "https://user:pass@a.test/b.png" },
      }).ok,
    ).toBe(false);
  });

  it("escapes user-controlled metadata", () => {
    const site = buildThemeSite(defaultThemeDocument, {
      name: '<img src=x onerror="alert(1)">',
      description: "A & B",
      author: "Ada",
    });
    expect(site.html).not.toContain("<img src=x");
    expect(site.html).toContain("&lt;img src=x");
    expect(site.html).toContain("A &amp; B");
  });
});
