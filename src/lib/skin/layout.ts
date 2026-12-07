import { type ProfileBlock, type ProfileBlockKind, type SkinConfig } from "@/lib/skin/schema";

/**
 * Ordered composition of the README.
 *
 * Each block is a visual section with its own content. Blocks only read the
 * theme for colours, so applying a theme to a skin can never rewrite the
 * profile content (see applyThemeToSkinConfig).
 */

export const BLOCK_KINDS: ProfileBlockKind[] = [
  "header",
  "about",
  "tech",
  "skills",
  "repos",
  "grid",
  "widgets",
  "socials",
  "badges",
  "banner",
  "divider",
  "text",
  "markdown",
  "visitors",
  "footer",
];

const BLOCK_LABELS: Record<ProfileBlockKind, string> = {
  header: "Header & identity",
  about: "About me",
  tech: "Tech stack",
  skills: "Skills",
  repos: "Repositories",
  grid: "Grid (project tiles)",
  widgets: "GitHub stats widgets",
  socials: "Social links",
  badges: "Badges",
  banner: "Custom banner",
  divider: "Divider",
  text: "Text section",
  markdown: "Markdown block",
  visitors: "Visitor counter",
  footer: "Footer",
};

export function blockKindLabel(kind: ProfileBlockKind) {
  return BLOCK_LABELS[kind];
}

export function blockLabel(block: ProfileBlock) {
  if (block.kind === "text" && block.title.trim()) return block.title.trim();
  return BLOCK_LABELS[block.kind];
}

/** Blocks whose content is edited elsewhere (identity, theme, widgets tabs). */
export function isLinkedBlock(block: ProfileBlock) {
  return (
    block.kind === "header" ||
    block.kind === "about" ||
    block.kind === "tech" ||
    block.kind === "widgets" ||
    block.kind === "visitors" ||
    block.kind === "footer" ||
    block.kind === "socials"
  );
}

/**
 * Reproduces the historical fixed order for skins saved before the builder
 * existed, so an old skin renders exactly as it used to.
 */
export function defaultLayout(config: SkinConfig): ProfileBlock[] {
  const layout: ProfileBlock[] = [
    { id: "header", kind: "header", enabled: true },
    { id: "about", kind: "about", enabled: config.about.enabled },
    { id: "tech", kind: "tech", enabled: true },
    { id: "widgets", kind: "widgets", enabled: true },
  ];

  config.sections.forEach((section, index) => {
    layout.push({
      id: section.id || `text-${index + 1}`,
      kind: "text",
      enabled: section.enabled,
      title: section.title,
      body: section.body,
    });
  });

  if (config.customMarkdown.trim()) {
    layout.push({ id: "markdown", kind: "markdown", enabled: true, body: config.customMarkdown });
  }

  layout.push(
    { id: "visitors", kind: "visitors", enabled: config.widgets.visitors.enabled },
    { id: "footer", kind: "footer", enabled: config.footer.enabled },
  );

  return layout;
}

export function effectiveLayout(config: SkinConfig): ProfileBlock[] {
  return config.layout.length > 0 ? config.layout : defaultLayout(config);
}

function uniqueId(layout: ProfileBlock[], base: string) {
  let candidate = base;
  let counter = 2;
  while (layout.some((block) => block.id === candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

/** Default content for a newly added block. */
export function createBlock(
  kind: ProfileBlockKind,
  existing: ProfileBlock[],
  prefix = "block",
): ProfileBlock {
  const id = uniqueId(existing, `${prefix}-${Date.now().toString(36)}`);
  switch (kind) {
    case "skills":
      return { id, kind, enabled: true, title: "Skills", mode: "tags", items: [] };
    case "grid":
      return {
        id,
        kind,
        enabled: true,
        title: "Projects",
        columns: 2,
        tiles: [{ image: "", title: "", href: "" }],
      };
    case "repos":
      return { id, kind, enabled: true, title: "Selected repositories", repos: [] };
    case "badges":
      return { id, kind, enabled: true, title: "Badges", items: [] };
    case "banner":
      return { id, kind, enabled: true, url: "", alt: "", height: 160 };
    case "divider":
      return { id, kind, enabled: true, variant: "gradient" };
    case "text":
      return { id, kind, enabled: true, title: "New section", body: "" };
    case "markdown":
      return { id, kind, enabled: true, body: "" };
    default:
      return { id, kind, enabled: true } as ProfileBlock;
  }
}

export function addBlock(layout: ProfileBlock[], block: ProfileBlock): ProfileBlock[] {
  return [...layout, block];
}

export function removeBlock(layout: ProfileBlock[], id: string): ProfileBlock[] {
  return layout.filter((block) => block.id !== id);
}

export function setBlockEnabled(
  layout: ProfileBlock[],
  id: string,
  enabled: boolean,
): ProfileBlock[] {
  return layout.map((block) => (block.id === id ? { ...block, enabled } : block));
}

/** Copies a block (content included) and inserts the copy right after it. */
export function duplicateBlock(layout: ProfileBlock[], id: string): ProfileBlock[] {
  const index = layout.findIndex((block) => block.id === id);
  if (index === -1) return layout;
  const source = layout[index] as ProfileBlock;
  const copy = { ...source, id: uniqueId(layout, `${source.id}-copy`) } as ProfileBlock;
  const next = [...layout];
  next.splice(index + 1, 0, copy);
  return next;
}

export function moveBlock(layout: ProfileBlock[], from: number, to: number): ProfileBlock[] {
  if (from === to || from < 0 || to < 0 || from >= layout.length || to >= layout.length) {
    return layout;
  }
  const next = [...layout];
  const [moved] = next.splice(from, 1);
  if (!moved) return layout;
  next.splice(to, 0, moved);
  return next;
}

/**
 * Keeps `layout` as the single source of truth when the legacy panels
 * (about, tech stack, widgets, footer, custom markdown) are edited.
 */
export function syncLegacyFields(config: SkinConfig): SkinConfig {
  const layout = effectiveLayout(config);
  return {
    ...config,
    version: 2,
    layout,
    about: { ...config.about, enabled: blockEnabled(layout, "about", config.about.enabled) },
    footer: { ...config.footer, enabled: blockEnabled(layout, "footer", config.footer.enabled) },
    widgets: {
      ...config.widgets,
      visitors: {
        ...config.widgets.visitors,
        enabled: blockEnabled(layout, "visitors", config.widgets.visitors.enabled),
      },
    },
  };
}

function blockEnabled(layout: ProfileBlock[], id: string, fallback: boolean) {
  const block = layout.find((entry) => entry.id === id);
  return block ? block.enabled : fallback;
}
