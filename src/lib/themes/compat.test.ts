import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseThemeDocument, THEME_SCHEMA_VERSION } from "@/lib/themes/schema";

describe("theme compatibility policy", () => {
  it("accepts a document without schemaVersion and reports it", () => {
    const result = parseThemeDocument({ name: "Legacy export" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.theme.schemaVersion).toBe(THEME_SCHEMA_VERSION);
    expect(result.warnings?.join(" ")).toMatch(/missing schemaversion/i);
  });

  it("accepts a newer 1.x minor and normalizes it", () => {
    const result = parseThemeDocument({ schemaVersion: "1.9.0", name: "Future minor" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.theme.schemaVersion).toBe(THEME_SCHEMA_VERSION);
    expect(result.migratedFrom).toBe("1.9.0");
    expect(result.warnings?.join(" ")).toMatch(/newer than 1\.1\.0/i);
  });

  it("upgrades a 1.0.0 theme by defaulting the new sections", () => {
    const result = parseThemeDocument({
      schemaVersion: "1.0.0",
      name: "Legacy 1.0 theme",
      colors: { primary: "#123456" },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.theme.schemaVersion).toBe(THEME_SCHEMA_VERSION);
    expect(result.theme.layout.composition).toBe("hero-split");
    expect(result.theme.animations.preset).toBe("subtle");
    expect(result.warnings?.join(" ")).toMatch(/new sections use their defaults/i);
  });

  it("rejects a future major because semantics cannot be guessed", () => {
    const result = parseThemeDocument({ schemaVersion: "2.0.0", name: "Unknown" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/2\.x is not supported/i);
  });

  it("migrates beta aliases into the canonical schema", () => {
    const result = parseThemeDocument({
      schemaVersion: "0.9.0",
      name: "Beta theme",
      colors: { bg: "#010203", textPrimary: "#F0F0F0" },
      typography: { font: "Georgia" },
      components: { radius: "18px", shadows: false },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.migratedFrom).toBe("0.9.0");
    expect(result.theme.colors.background).toBe("#010203");
    expect(result.theme.colors.text).toBe("#F0F0F0");
    expect(result.theme.typography.fontFamily).toBe("Georgia");
    expect(result.theme.components.borderRadius).toBe(18);
    expect(result.theme.components.shadows).toBe(false);
    expect(result.warnings?.join(" ")).toMatch(/beta/i);
  });

  it("drops unknown fields so stored and exported documents stay canonical", () => {
    const result = parseThemeDocument({
      schemaVersion: "1.0.0",
      name: "Canonical",
      futureField: { anything: true },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect("futureField" in result.theme).toBe(false);
  });

  it("ships a public JSON Schema matching the documented categories", () => {
    const schema = JSON.parse(readFileSync("public/theme.schema.json", "utf8")) as {
      $schema: string;
      required: string[];
      properties: {
        schemaVersion: { pattern: string };
        category: { enum: string[] };
      };
      $defs: { color: { pattern: string } };
    };
    expect(schema.$schema).toContain("json-schema.org");
    expect(schema.required).toContain("name");
    expect(schema.properties.schemaVersion.pattern).toContain("1");
    expect(schema.properties.category.enum).toHaveLength(18);
    expect(schema.$defs.color.pattern).toContain("[0-9a-fA-F]");
  });
});
