import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import {
  buildThemeZip,
  fetchRemoteTheme,
  parseThemeJsonText,
} from "@/lib/themes/io";
import { defaultThemeDocument } from "@/lib/themes/schema";

describe("theme import safety", () => {
  it("rejects non-https URLs", async () => {
    await expect(fetchRemoteTheme("http://example.com/theme.json")).rejects.toThrow(/https/i);
  });

  it("rejects loopback and private hosts", async () => {
    await expect(fetchRemoteTheme("https://127.0.0.1/theme.json")).rejects.toThrow(/private/i);
    await expect(fetchRemoteTheme("https://localhost/theme.json")).rejects.toThrow(/local|private/i);
    await expect(fetchRemoteTheme("https://[::1]/theme.json")).rejects.toThrow(/private/i);
  });

  it("rejects scripts and invalid JSON", () => {
    expect(parseThemeJsonText('<script>alert(1)</script>').ok).toBe(false);
    expect(parseThemeJsonText("{not json").ok).toBe(false);
    expect(parseThemeJsonText(JSON.stringify(defaultThemeDocument)).ok).toBe(true);
  });
});

describe("theme ZIP export", () => {
  it("contains the configuration, docs and generated assets", async () => {
    const archive = await buildThemeZip(defaultThemeDocument, {
      name: defaultThemeDocument.name,
      description: defaultThemeDocument.description,
      author: defaultThemeDocument.author,
    });
    const zip = await JSZip.loadAsync(archive);
    const names = Object.keys(zip.files);

    expect(names).toContain("theme.json");
    expect(names).toContain("README.md");
    expect(names).toContain("THEME.md");
    expect(names).toContain("LICENSE");
    expect(names).toContain(".nojekyll");
    expect(names).toContain("assets/banner.svg");
    expect(names).toContain("site/index.html");
    expect(names).toContain("site/styles.css");
    expect(names).toContain("site/theme.json");

    const json = JSON.parse(await zip.file("theme.json")!.async("string"));
    expect(json.schemaVersion).toBe("1.1.0");
    expect(json.name).toBe(defaultThemeDocument.name);

    const banner = await zip.file("assets/banner.svg")!.async("string");
    expect(banner).toContain("<svg");
    expect(banner).toContain(defaultThemeDocument.colors.gradientFrom);

    const site = await zip.file("site/index.html")!.async("string");
    expect(site).not.toContain("<script");
    expect(site).toContain("styles.css");
  });
});
