import { compositionEntry, type ThemeComposition } from "@/lib/themes/catalog";
import type { ThemeDocument } from "@/lib/themes/schema";

/**
 * Templates whose identity depends on CSS 3D. GitHub's Markdown renderer
 * strips styles, transforms and animation, so these can never be described as
 * "README compatible" beyond a static image. The checker below is the single
 * source of truth for that distinction.
 */
export const PAGES_ONLY_COMPOSITIONS = [
  "cyber-city",
  "orbit",
  "glass-depth",
  "chrome",
  "island",
] as const satisfies readonly ThemeComposition[];

export type CompatibilitySupport = "yes" | "no" | "fallback";

export type CompatibilityRow = {
  id:
    | "images"
    | "badges"
    | "gif"
    | "custom-css"
    | "css-3d"
    | "webgl"
    | "custom-js"
    | "interactions"
    | "particles"
    | "reduced-motion";
  label: string;
  readme: CompatibilitySupport;
  pages: CompatibilitySupport;
  note?: string;
};

export type TemplateCompatibility = {
  pagesOnly: boolean;
  composition: string;
  compositionLabel: string;
  headline: string;
  readmeFallback: string;
  rows: CompatibilityRow[];
};

const SUPPORT_LABEL: Record<CompatibilitySupport, string> = {
  yes: "Yes",
  no: "No",
  fallback: "Static fallback",
};

export function compatibilityLabel(value: CompatibilitySupport) {
  return SUPPORT_LABEL[value];
}

function usesCss3d(theme: ThemeDocument, pagesOnly: boolean) {
  return pagesOnly || theme.animations.effects.includes("tilt-3d");
}

function usesParticles(theme: ThemeDocument, pagesOnly: boolean) {
  return (
    pagesOnly ||
    theme.animations.effects.some((effect) =>
      ["particles", "starfield", "aurora", "wave"].includes(effect),
    ) ||
    ["starfield", "particles-network", "matrix-rain", "aurora"].includes(
      theme.animations.background,
    )
  );
}

/**
 * Declarative compatibility matrix. It only reports what the shipped template
 * actually does: the GitHub Pages export is dependency-free HTML/CSS with no
 * JavaScript and no WebGL, so those rows are explicitly "No".
 */
export function templateCompatibility(
  theme: ThemeDocument,
): TemplateCompatibility {
  const composition = compositionEntry(theme.layout.composition);
  const pagesOnly = (PAGES_ONLY_COMPOSITIONS as readonly string[]).includes(
    theme.layout.composition,
  );
  const css3d = usesCss3d(theme, pagesOnly);
  const particles = usesParticles(theme, pagesOnly);
  const hasInteractions =
    theme.animations.interactions.length > 0 || pagesOnly;

  const rows: CompatibilityRow[] = [
    {
      id: "images",
      label: "Images & banners",
      readme: "yes",
      pages: "yes",
      note: "Markdown images and page assets are proxied by GitHub.",
    },
    {
      id: "badges",
      label: "Badges & stats",
      readme: "yes",
      pages: "yes",
      note: "Shields.io and GitHub readme-stats render as remote images.",
    },
    {
      id: "gif",
      label: "Animated GIF",
      readme: "yes",
      pages: "yes",
      note: "GitHub renders GIFs in Markdown; they loop without interaction.",
    },
    {
      id: "custom-css",
      label: "Custom CSS",
      readme: "no",
      pages: "yes",
      note: "GitHub strips <style> and style attributes from Markdown.",
    },
    {
      id: "css-3d",
      label: "CSS 3D & perspective",
      readme: css3d ? "fallback" : "no",
      pages: css3d ? "yes" : "no",
      note: css3d
        ? "README gets a static PNG or GIF; the scene is Pages-only."
        : "This composition has no 3D scene.",
    },
    {
      id: "webgl",
      label: "Three.js / WebGL",
      readme: pagesOnly ? "fallback" : "no",
      pages: "no",
      note: "No WebGL engine is shipped: every scene is CSS 3D.",
    },
    {
      id: "custom-js",
      label: "Custom JavaScript",
      readme: "no",
      pages: "no",
      note: "The Pages export is deliberately script-free.",
    },
    {
      id: "interactions",
      label: "Hover interactions",
      readme: "no",
      pages: hasInteractions ? "yes" : "no",
      note: "Hover needs CSS; a README only offers image links.",
    },
    {
      id: "particles",
      label: "Particles, rain & orbits",
      readme: particles ? "fallback" : "no",
      pages: particles ? "yes" : "no",
      note: "Animated overlays are pure CSS keyframes on Pages.",
    },
    {
      id: "reduced-motion",
      label: "prefers-reduced-motion",
      readme: "no",
      pages: "yes",
      note: "Every Pages export disables motion when the OS asks for it.",
    },
  ];

  return {
    pagesOnly,
    composition: composition.id,
    compositionLabel: composition.label,
    headline: pagesOnly
      ? "3D experience — GitHub Pages only"
      : "README-safe structure — Pages enhances it",
    readmeFallback: pagesOnly
      ? "Export a static PNG or animated GIF banner for the README, and link to the Pages site for the interactive scene. Never claim the 3D scene renders in Markdown."
      : "The README keeps the palette, typography and badges; the full layout and motion are only available on the Pages site.",
    rows,
  };
}
