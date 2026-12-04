import { describe, expect, it } from "vitest";
import {
  defaultSkinConfig,
  parseSkinConfig,
  validateSkinConfig,
} from "@/lib/skin/schema";

describe("skin config", () => {
  it("fills missing fields from defaults", () => {
    const config = parseSkinConfig({ theme: { accent: "#22C55E" } });
    expect(config.theme.accent).toBe("#22C55E");
    expect(config.theme.background).toBe(defaultSkinConfig.theme.background);
    expect(config.widgets.stats.enabled).toBe(true);
    expect(config.identity.socials).toEqual(defaultSkinConfig.identity.socials);
  });

  it("falls back to defaults when a color is invalid", () => {
    const config = parseSkinConfig({ theme: { accent: "not-a-color" } });
    expect(config).toEqual(defaultSkinConfig);
  });

  it("keeps unknown properties out of the parsed config", () => {
    const config = parseSkinConfig({ injected: true, theme: { accent: "#111111" } });
    expect(config).not.toHaveProperty("injected");
  });

  it("validates input used by server actions", () => {
    expect(validateSkinConfig(defaultSkinConfig).success).toBe(true);
    expect(validateSkinConfig({ ...defaultSkinConfig, techStack: "typescript" }).success).toBe(
      false,
    );
  });
});
