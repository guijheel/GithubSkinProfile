import { describe, expect, it } from "vitest";
import { parseSkinConfig } from "@/lib/skin/schema";
import { applyThemeToSkinConfig } from "@/lib/themes/apply";
import { parseThemeDocument } from "@/lib/themes/schema";
import { themeToSkinConfig } from "@/lib/themes/convert";

const themeInput = {
  schemaVersion: "1.0.0",
  name: "Sunset Gradient",
  description: "Warm theme",
  category: "gradient",
  colors: {
    background: "#1A0B12",
    primary: "#F97316",
    secondary: "#EC4899",
    accent: "#FDBA74",
    text: "#FFF7ED",
    muted: "#D6B4A5",
    border: "#4C1D2E",
  },
  banner: { variant: "gradient" as const },
};

const existingConfig = parseSkinConfig({
  identity: {
    displayName: "Ada Lovelace",
    headline: "Platform engineer",
    bio: "I build developer tools.",
    location: "London",
    website: "ada.dev",
    email: "ada@example.com",
    socials: [
      { platform: "github", url: "https://github.com/ada" },
      { platform: "x", url: "https://x.com/ada" },
    ],
  },
  theme: { accent: "#111111", background: "#000000", divider: "line" },
  header: {
    variant: "minimal",
    bannerUrl: "https://example.com/ada-banner.png",
    typingLines: ["I build developer tools."],
    subtitle: "Hand-written subtitle",
    showAvatar: true,
    avatarSize: 140,
  },
  about: { enabled: true, title: "A little about me", body: "My own about text." },
  widgets: {
    stats: { enabled: false, showIcons: false, includeAllCommits: false },
    languages: { enabled: true, layout: "normal", count: 12 },
    streak: { enabled: false },
    trophies: { enabled: true, columns: 8 },
    activity: { enabled: true, days: 90 },
    visitors: { enabled: false, label: "Readers" },
    socialBadges: { enabled: false },
  },
  techStack: ["TypeScript", "Rust"],
  sections: [{ id: "projects", title: "Projects", body: "Things I made.", enabled: true }],
  footer: { enabled: true, text: "Made by Ada" },
  customMarkdown: "## Hand-written markdown",
});

describe("theme application", () => {
  it("changes presentation without losing any profile content", () => {
    const parsed = parseThemeDocument(themeInput);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const applied = applyThemeToSkinConfig(existingConfig, parsed.theme);

    expect(applied.identity).toEqual(existingConfig.identity);
    expect(applied.about).toEqual(existingConfig.about);
    expect(applied.widgets).toEqual(existingConfig.widgets);
    expect(applied.techStack).toEqual(existingConfig.techStack);
    expect(applied.sections).toEqual(existingConfig.sections);
    expect(applied.footer).toEqual(existingConfig.footer);
    expect(applied.customMarkdown).toBe(existingConfig.customMarkdown);

    // Content inside the header is preserved too.
    expect(applied.header.typingLines).toEqual(existingConfig.header.typingLines);
    expect(applied.header.subtitle).toBe(existingConfig.header.subtitle);
    expect(applied.header.bannerUrl).toBe(existingConfig.header.bannerUrl);
    expect(applied.header.showAvatar).toBe(true);
    expect(applied.header.avatarSize).toBe(140);

    // Only the presentation changed.
    expect(applied.theme.accent).toBe("#F97316");
    expect(applied.theme.mode).toBe("dark");
    expect(applied.theme.divider).toBe("gradient");
    expect(applied.header.variant).toBe("gradient");
  });

  it("uses the theme banner when it provides artwork", () => {
    const parsed = parseThemeDocument({
      ...themeInput,
      banner: { variant: "image", imageUrl: "https://example.com/theme-banner.png" },
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const applied = applyThemeToSkinConfig(existingConfig, parsed.theme);
    expect(applied.header.variant).toBe("banner");
    expect(applied.header.bannerUrl).toBe("https://example.com/theme-banner.png");
    expect(applied.identity.headline).toBe("Platform engineer");
  });

  it("uses the profile as content only when creating a new skin", () => {
    const parsed = parseThemeDocument({ ...themeInput, banner: { variant: "typing" } });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const config = themeToSkinConfig(parsed.theme, {
      username: "ada",
      name: "Ada Lovelace",
      bio: "I build developer tools.",
      location: "London",
    });

    expect(config.identity.displayName).toBe("Ada Lovelace");
    expect(config.identity.bio).toBe("I build developer tools.");
    expect(config.header.typingLines).toEqual(["I build developer tools."]);
    expect(config.widgets.languages.count).toBe(8);
    expect(config.techStack).toEqual([]);
  });
});
