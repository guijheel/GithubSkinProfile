import { describe, expect, it } from "vitest";
import {
  THEME_SCHEMA_VERSION,
  defaultThemeDocument,
  parseThemeDocument,
} from "@/lib/themes/schema";
import { BUILTIN_THEMES } from "@/lib/themes/builtin";
import { themeToSkinConfig } from "@/lib/themes/convert";

const referenceTheme = {
  schemaVersion: "1.0.0",
  id: "midnight-purple",
  name: "Midnight Purple",
  description: "A premium dark purple developer theme",
  author: "GitHub Skin Studio",
  version: "1.0.0",
  category: "dark",
  tags: ["dark", "purple", "developer"],
  colors: {
    background: "#09090B",
    surface: "#18181B",
    primary: "#8B5CF6",
    secondary: "#6366F1",
    accent: "#C084FC",
    text: "#FAFAFA",
    muted: "#A1A1AA",
    border: "#27272A",
  },
  typography: { fontFamily: "Inter", headingWeight: 700, bodyWeight: 400 },
  components: { borderRadius: "12px", shadows: true, gradients: true },
  preview: { banner: null, thumbnail: null },
};

describe("theme format", () => {
  it("accepts the documented reference theme and fills optional tokens", () => {
    const result = parseThemeDocument(referenceTheme);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.theme.colors.primary).toBe("#8B5CF6");
    expect(result.theme.colors.link).toBeTruthy();
    expect(result.theme.widgets.stats).toBe(true);
    expect(result.theme.schemaVersion).toBe(THEME_SCHEMA_VERSION);
  });

  it("rejects a future major schema version", () => {
    const result = parseThemeDocument({ ...referenceTheme, schemaVersion: "2.0.0" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("1.x");
  });

  it("rejects invalid colors and unsafe CSS variables", () => {
    expect(parseThemeDocument({ ...referenceTheme, colors: { primary: "purple" } }).ok).toBe(false);
    const unsafe = parseThemeDocument({
      ...referenceTheme,
      advanced: { cssVariables: { "--x": "red;}</style>" } },
    });
    expect(unsafe.ok).toBe(false);
  });

  it("round-trips an exported document", () => {
    const result = parseThemeDocument(defaultThemeDocument);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const roundTrip = parseThemeDocument(JSON.parse(JSON.stringify(result.theme)));
    expect(roundTrip.ok).toBe(true);
    if (roundTrip.ok) expect(roundTrip.theme).toEqual(result.theme);
  });

  it("ships a built-in theme for every non-custom category", () => {
    const slugs = new Set(BUILTIN_THEMES.map((theme) => theme.slug));
    expect(slugs.size).toBe(BUILTIN_THEMES.length);
    const categories = new Set(BUILTIN_THEMES.map((theme) => theme.theme.category));
    for (const category of [
      "dark",
      "light",
      "minimalist",
      "cyberpunk",
      "neon",
      "retro",
      "gaming",
      "anime",
      "nature",
      "ocean",
      "space",
      "glassmorphism",
      "gradient",
      "terminal",
      "professional",
      "creative",
      "monochrome",
    ]) {
      expect(categories.has(category as never)).toBe(true);
    }
    for (const builtin of BUILTIN_THEMES) {
      expect(parseThemeDocument(builtin.theme).ok).toBe(true);
    }
  });
});

describe("theme to skin conversion", () => {
  it("maps theme colors and light/dark mode into the README configuration", () => {
    const parsed = parseThemeDocument({ ...referenceTheme, banner: { variant: "typing" } });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const config = themeToSkinConfig(parsed.theme, {
      username: "adadev",
      name: "Ada Lovelace",
      bio: "Engineer",
    });

    expect(config.theme.accent).toBe("#8B5CF6");
    // The reference theme does not define a badge color, so the default applies.
    expect(config.theme.badge).toBe("#7C5CFC");
    expect(config.theme.mode).toBe("dark");
    expect(config.header.variant).toBe("typing");
    expect(config.identity.socials[0]?.url).toBe("https://github.com/adadev");
  });

  it("detects light themes from the background luminance", () => {
    const parsed = parseThemeDocument({
      ...referenceTheme,
      colors: { ...referenceTheme.colors, background: "#FAFAF9", text: "#111111" },
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const config = themeToSkinConfig(parsed.theme, { username: "test" });
    expect(config.theme.mode).toBe("light");
  });
});
