import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUILTIN_THEMES } from "@/lib/themes/builtin";

/**
 * Generates THEME_MATRIX.md from the real library, so the table can never drift
 * from the code. Also guards that identity application stays within the limits
 * the animation engine accepts.
 */
describe("theme matrix", () => {
  it("writes the matrix and keeps motion within bounds", () => {
    const rows = BUILTIN_THEMES.map(({ slug, theme }) => {
      const animations = theme.animations;
      return [
        slug,
        theme.name.replace(/\|/g, "/"),
        theme.category,
        theme.layout.composition,
        theme.typography.fontFamily,
        animations.preset,
        String(animations.durationMs ?? ""),
        (animations.effects ?? []).join(" "),
      ];
    });

    for (const { theme } of BUILTIN_THEMES) {
      const effects = theme.animations.effects ?? [];
      expect(effects.length, theme.name).toBeLessThanOrEqual(4);
    }

    const header = "| slug | nom | catégorie | composition | police | motion | ms | effets |";
    const divider = "| --- | --- | --- | --- | --- | --- | --- | --- |";
    const body = rows.map((row) => `| ${row.join(" | ")} |`).join("\n");
    const doc = [
      "# Matrice des thèmes intégrés",
      "",
      "Généré par `src/lib/themes/matrix.test.ts` — ne pas éditer à la main.",
      "",
      `Thèmes : **${rows.length}**.`,
      "",
      header,
      divider,
      body,
      "",
    ].join("\n");

    writeFileSync("THEME_MATRIX.md", doc, "utf8");
    expect(rows).toHaveLength(BUILTIN_THEMES.length);
  });
});
