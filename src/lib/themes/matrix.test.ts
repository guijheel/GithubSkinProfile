import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUILTIN_THEMES } from "@/lib/themes/builtin";
import { contrastRatio } from "@/lib/themes/quality";

/**
 * Generates THEME_MATRIX.md from the real library, so the table can never drift
 * from the code. Also guards that identity application stays within the limits
 * the animation engine accepts.
 */
describe("theme matrix", () => {
  it("writes the matrix and keeps motion within bounds", () => {
    // Measured, not estimated: body text against background, WCAG formula.
    const contrasts = BUILTIN_THEMES.map(({ theme }) => {
      const ratio = contrastRatio(
        theme.colors.text ?? "#C9D1D9",
        theme.colors.background ?? "#0D1117",
      );
      return ratio ? `${ratio.toFixed(2)}:1` : "n/a";
    });
    const belowAa = BUILTIN_THEMES.filter((_, index) => {
      const value = Number.parseFloat(contrasts[index] ?? "");
      return Number.isFinite(value) && value < 4.5;
    }).length;

    const rows = BUILTIN_THEMES.map(({ slug, theme }, index) => {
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
        contrasts[index],
      ];
    });

    for (const { theme } of BUILTIN_THEMES) {
      const effects = theme.animations.effects ?? [];
      expect(effects.length, theme.name).toBeLessThanOrEqual(4);
    }

    const header = "| slug | nom | catégorie | composition | police | motion | ms | effets | contraste |";
    const divider = "| --- | --- | --- | --- | --- | --- | --- | --- | --- |";
    const body = rows.map((row) => `| ${row.join(" | ")} |`).join("\n");
    const doc = [
      "# Matrice des thèmes intégrés",
      "",
      "Généré par `src/lib/themes/matrix.test.ts` — ne pas éditer à la main.",
      "",
      `Thèmes : **${rows.length}**. Contrastes sous le seuil AA 4.5:1 : **${belowAa}**.`,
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
