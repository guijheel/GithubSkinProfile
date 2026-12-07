import { describe, expect, it } from "vitest";
import {
  addBlock,
  createBlock,
  defaultLayout,
  duplicateBlock,
  effectiveLayout,
  moveBlock,
  removeBlock,
  setBlockEnabled,
  syncLegacyFields,
} from "@/lib/skin/layout";
import { defaultSkinConfig, parseSkinConfig } from "@/lib/skin/schema";

const config = parseSkinConfig({
  ...defaultSkinConfig,
  about: { enabled: false, title: "About", body: "Hello" },
  sections: [
    { id: "exp", title: "Experience", body: "Worked" },
    { id: "hidden", title: "Old", body: "", enabled: false },
  ],
  customMarkdown: "<!-- extra -->",
});

describe("profile layout", () => {
  it("reproduces the historical order for skins saved before the builder", () => {
    const layout = effectiveLayout(config);

    expect(layout.map((block) => block.kind)).toEqual([
      "header",
      "about",
      "tech",
      "widgets",
      "text",
      "text",
      "markdown",
      "visitors",
      "footer",
    ]);
    // The legacy about toggle still hides the block.
    expect(layout[1]).toMatchObject({ kind: "about", enabled: false });
    expect(layout[4]).toMatchObject({ id: "exp", kind: "text", title: "Experience" });
    expect(config.layout).toEqual([]);
  });

  it("keeps an explicit layout untouched", () => {
    const explicit = parseSkinConfig({ ...config, layout: [{ id: "b", kind: "divider" }] });
    expect(effectiveLayout(explicit).map((block) => block.kind)).toEqual(["divider"]);
  });

  it("adds, hides, duplicates, moves and removes blocks", () => {
    const skills = createBlock("skills", [], "skills");
    let layout = addBlock(defaultLayout(config), skills);
    expect(layout.at(-1)?.kind).toBe("skills");

    layout = setBlockEnabled(layout, skills.id, false);
    expect(layout.find((block) => block.id === skills.id)?.enabled).toBe(false);

    layout = duplicateBlock(layout, "exp");
    const texts = layout.filter((block) => block.kind === "text");
    expect(texts).toHaveLength(3);
    expect(texts[1]?.id).not.toBe(texts[0]?.id);

    layout = moveBlock(layout, 0, 2);
    expect(layout[2]?.kind).toBe("header");

    const before = layout.length;
    layout = removeBlock(layout, "exp");
    expect(layout).toHaveLength(before - 1);
    expect(layout.some((block) => block.id === "exp")).toBe(false);
  });

  it("gives copies and new blocks unique ids", () => {
    const layout = defaultLayout(config);
    const copy = duplicateBlock(layout, "markdown");
    const ids = copy.map((block) => block.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("syncs the legacy toggles into the layout", () => {
    const synced = syncLegacyFields({
      ...defaultSkinConfig,
      footer: { enabled: false, text: "" },
      widgets: { ...defaultSkinConfig.widgets, visitors: { enabled: false, label: "" } },
    });

    expect(synced.version).toBe(2);
    expect(synced.layout.find((block) => block.kind === "footer")?.enabled).toBe(false);
    expect(synced.layout.find((block) => block.kind === "visitors")?.enabled).toBe(false);
  });
});
