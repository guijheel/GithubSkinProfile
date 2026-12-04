import JSZip from "jszip";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import {
  THEME_SCHEMA_VERSION,
  parseThemeDocument,
  type ThemeDocument,
} from "@/lib/themes/schema";
import { buildThemeSite } from "@/lib/themes/site";
import { compositionReadmeNote } from "@/lib/themes/layout";
import { compositionEntry } from "@/lib/themes/catalog";
import { resolveAnimations, animationSummary } from "@/lib/themes/animations";

const MAX_THEME_BYTES = 200_000;
const MAX_REDIRECTS = 3;

function isPrivateAddress(address: string) {
  if (address.startsWith("::ffff:")) return isPrivateAddress(address.slice(7));
  if (address === "::1" || address === "::") return true;
  if (/^f[cd][0-9a-f]{2}:/i.test(address) || /^fe80:/i.test(address)) return true;
  if (!isIP(address)) return true;

  const octets = address.split(".").map(Number);
  if (octets.length !== 4) return false;
  const [a = 0, b = 0] = octets;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

async function assertSafeHttpsUrl(rawUrl: string) {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("This is not a valid URL.");
  }
  if (url.protocol !== "https:") throw new Error("Only https:// URLs can be imported.");
  if (url.username || url.password) throw new Error("URLs with credentials are not allowed.");
  if (url.port && url.port !== "443") throw new Error("Only the standard HTTPS port is allowed.");

  const hostname = url.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new Error("Local and private hosts cannot be imported.");
  }

  const addresses = isIP(hostname)
    ? [{ address: hostname }]
    : await lookup(hostname, { all: true, verbatim: true }).catch(() => []);
  if (addresses.length === 0) throw new Error("The host could not be resolved.");
  if (addresses.some((entry) => isPrivateAddress(entry.address))) {
    throw new Error("Private network addresses cannot be imported.");
  }
  return url;
}

/** Fetches a remote theme JSON with SSRF protection, redirect re-validation and size limits. */
export async function fetchRemoteTheme(
  rawUrl: string,
): Promise<{ document: unknown; source: string }> {
  let current = rawUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const url = await assertSafeHttpsUrl(current);
    const response = await fetch(url, {
      redirect: "manual",
      headers: { Accept: "application/json, text/plain;q=0.9", "User-Agent": "github-skin-studio" },
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location) throw new Error("The import URL redirected without a destination.");
      current = new URL(location, url).toString();
      continue;
    }
    if (!response.ok) {
      throw new Error(`The remote server returned ${response.status}.`);
    }

    const declared = Number(response.headers.get("content-length") ?? "0");
    if (declared > MAX_THEME_BYTES) throw new Error("The remote theme is larger than 200 KB.");

    const text = await response.text();
    if (text.length > MAX_THEME_BYTES) throw new Error("The remote theme is larger than 200 KB.");
    if (/<script|javascript:/i.test(text)) {
      throw new Error("The file contains script content and cannot be imported.");
    }
    try {
      return { document: JSON.parse(text), source: url.toString() };
    } catch {
      throw new Error("The remote file is not valid JSON.");
    }
  }
  throw new Error("Too many redirects while importing the theme.");
}

/** Imports theme.json from a public GitHub repository via raw.githubusercontent.com. */
export async function fetchThemeFromGithub(input: {
  repository: string;
  path?: string;
  branch?: string;
}) {
  const repo = input.repository.trim();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo) || repo.split("/").some((part) => part === "." || part === "..")) {
    throw new Error("Use the owner/repository format, e.g. octocat/my-theme.");
  }
  const path = (input.path?.trim() || "theme.json").replace(/^\/+/, "");
  if (path.includes("..") || !/^[A-Za-z0-9._/-]+$/.test(path)) {
    throw new Error("Invalid file path inside the repository.");
  }
  const branch = (input.branch?.trim() || "HEAD").replace(/[^A-Za-z0-9._/-]/g, "");
  if (!branch || branch.includes("..") || branch.startsWith("/")) {
    throw new Error("Invalid branch name.");
  }
  const url = `https://raw.githubusercontent.com/${repo}/${branch}/${path}`;
  const result = await fetchRemoteTheme(url);
  return { ...result, source: `github:${repo}/${path}` };
}

function escapeXml(value: string) {
  return value.replace(/[<>&"']/g, (character) => {
    switch (character) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case '"':
        return "&quot;";
      default:
        return "&apos;";
    }
  });
}

function themeBannerSvg(document: ThemeDocument, name: string) {
  const { colors } = document;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="320" viewBox="0 0 1200 320" role="img" aria-label="' +
      escapeXml(name) +
      ' banner">',
    "<defs>",
    `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${colors.background}"/><stop offset="1" stop-color="${colors.surface}"/></linearGradient>`,
    `<linearGradient id="accent" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${colors.gradientFrom}"/><stop offset="1" stop-color="${colors.gradientTo}"/></linearGradient>`,
    "</defs>",
    '<rect width="1200" height="320" fill="url(#bg)"/>',
    '<circle cx="1040" cy="40" r="220" fill="url(#accent)" opacity="0.18"/>',
    '<rect x="72" y="86" width="8" height="148" rx="4" fill="url(#accent)"/>',
    `<text x="108" y="150" fill="${colors.text}" font-family="Inter, Arial, sans-serif" font-size="52" font-weight="700">${escapeXml(name)}</text>`,
    `<text x="108" y="198" fill="${colors.muted}" font-family="Inter, Arial, sans-serif" font-size="22">${escapeXml(document.description || document.category)}</text>`,
    `<text x="108" y="248" fill="${colors.accent}" font-family="Inter, Arial, sans-serif" font-size="16" letter-spacing="4">GITHUB SKIN STUDIO · THEME ${escapeXml(document.version)}</text>`,
    "</svg>",
  ].join("\n");
}

export async function buildThemeZip(
  document: ThemeDocument,
  meta: { name: string; description: string; author: string },
): Promise<Buffer> {
  const zip = new JSZip();
  const json = JSON.stringify({ ...document, schemaVersion: THEME_SCHEMA_VERSION }, null, 2);

  zip.file("theme.json", json);
  zip.file(
    "README.md",
    [
      `# ${meta.name}`,
      "",
      meta.description || "A GitHub profile theme.",
      "",
      "## Install",
      "",
      "1. Open GitHub Skin Studio → Theme Studio → Import.",
      "2. Upload `theme.json` (or this zip archive).",
      "3. Preview the theme, then apply it to create a skin.",
      "",
      "## Files",
      "",
      "- `theme.json` — the complete theme configuration (schema 1.x).",
      "- `THEME.md` — theme documentation and design tokens.",
      "- `LICENSE` — license of this theme.",
      "- `assets/banner.svg` — editable gradient banner generated from the palette.",
      "- `assets/thumbnail.*` — optional thumbnail included with the theme.",
      "- `site/` — a dependency-free static demo, ready for GitHub Pages.",
      "- `.nojekyll` — disables Jekyll processing on GitHub Pages.",
      "",
      "## GitHub Pages",
      "",
      "1. Create a public repository and push the contents of `site/` to its `gh-pages` branch (or the repository root).",
      "2. In repository Settings → Pages, select the branch and the `/ (root)` folder.",
      "3. The generated page has no JavaScript and no server requirement.",
      "",
      `Created by ${meta.author} with GitHub Skin Studio.`,
      "",
    ].join("\n"),
  );
  const composition = compositionEntry(document.layout.composition);
  const motion = animationSummary(resolveAnimations(document));

  zip.file(
    "THEME.md",
    [
      `# ${meta.name} — design tokens`,
      "",
      `Category: ${document.category}`,
      `Version: ${document.version}`,
      `License: ${document.license}`,
      `Schema: ${THEME_SCHEMA_VERSION}`,
      "",
      "## Composition",
      "",
      `- Layout: \`${document.layout.composition}\` — ${composition.description}`,
      `- Density: ${document.layout.density}`,
      `- Alignment: ${document.layout.align}`,
      `- Content width: ${document.layout.maxWidth}px`,
      "",
      `README fallback: ${compositionReadmeNote(document)}`,
      "",
      "## Animations",
      "",
      `- Preset: ${motion.preset} (${motion.cost} cost)`,
      `- Entrance: ${motion.entrance ?? "none"}`,
      `- Background: ${motion.background ?? "none"}`,
      `- Effects: ${motion.effects.join(", ") || "none"}`,
      `- Interactions: ${motion.interactions.join(", ") || "none"}`,
      "",
      "Animations are CSS only. They are disabled automatically under",
      "`prefers-reduced-motion: reduce`, and `preset: \"none\"` produces a static page.",
      "",
      "## Two renders",
      "",
      "- **GitHub README**: colors, badge style, divider and typography weights only.",
      "  GitHub does not allow custom CSS or fonts on profiles.",
      "- **GitHub Pages**: the full composition and motion layer, generated in `site/`.",
      "",
      "## Colors",
      "",
      ...Object.entries(document.colors).map(([key, value]) => `- **${key}**: \`${value}\``),
      "",
      "## Typography",
      "",
      `- Font family: ${document.typography.fontFamily}`,
      `- Heading weight: ${document.typography.headingWeight}`,
      `- Body weight: ${document.typography.bodyWeight}`,
      "",
    ].join("\n"),
  );
  zip.file(
    "LICENSE",
    `${document.license}\n\nTheme "${meta.name}" by ${meta.author}.\n`,
  );

  const site = buildThemeSite(document, meta);
  zip.file("site/index.html", site.html);
  zip.file("site/styles.css", site.css);
  zip.file("site/theme.json", json);
  zip.file(
    "site/README.md",
    [
      `# ${meta.name} — static theme demo`,
      "",
      "This directory is a standalone GitHub Pages site. It uses only HTML and CSS.",
      "",
      "## Publish",
      "",
      "1. Create a public GitHub repository.",
      "2. Push the contents of this directory to the `gh-pages` branch or the default branch.",
      "3. Enable Pages in Settings → Pages and select the branch with the `/ (root)` folder.",
      "",
      `Theme ${document.version} · ${document.license} · schema ${THEME_SCHEMA_VERSION}.`,
      "",
    ].join("\n"),
  );
  zip.file(".nojekyll", "");

  zip.file("assets/banner.svg", themeBannerSvg(document, meta.name));

  const thumbnail = document.preview.thumbnail;
  if (thumbnail?.startsWith("data:image/")) {
    const match = /^data:image\/(png|jpeg|webp|gif);base64,(.+)$/.exec(thumbnail);
    if (match?.[1] && match[2]) {
      zip.file(`assets/thumbnail.${match[1] === "jpeg" ? "jpg" : match[1]}`, match[2], {
        base64: true,
      });
    }
  } else {
    zip.file(
      "assets/README.txt",
      [
        "Theme assets",
        "",
        "banner.svg is generated from the theme palette and can be used in a README or a release.",
        "Remote assets stay referenced by https URL in theme.json and are never downloaded during import.",
        "",
      ].join("\n"),
    );
  }

  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

export function parseThemeJsonText(text: string) {
  if (text.length > MAX_THEME_BYTES) {
    return { ok: false as const, error: "The theme file is larger than 200 KB." };
  }
  if (/<script|javascript:/i.test(text)) {
    return { ok: false as const, error: "Script content is not allowed in a theme." };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false as const, error: "This file is not valid JSON." };
  }
  return parseThemeDocument(parsed);
}
