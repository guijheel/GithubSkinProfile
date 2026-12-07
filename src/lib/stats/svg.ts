/**
 * Dependency-free SVG cards for profile widgets.
 *
 * These replace third-party services (github-readme-stats, trophy, activity
 * graph) that now answer 402/503. Output is static SVG: no script, no external
 * font, no network request at render time, so GitHub camo can cache it.
 */

export type CardTheme = {
  background: string;
  border: string;
  title: string;
  text: string;
  muted: string;
  accent: string;
};

export const DEFAULT_CARD_THEME: CardTheme = {
  background: "#0D1117",
  border: "#30363D",
  title: "#F0F6FC",
  text: "#C9D1D9",
  muted: "#8B949E",
  accent: "#58A6FF",
};

export type StatItem = { label: string; value: number | string };

export type LanguageSlice = { name: string; percent: number; color: string };

/** Only `#rgb` / `#rrggbb` reach the SVG, so a theme cannot inject attributes. */
function color(value: string, fallback: string): string {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value : fallback;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function themeOf(theme?: Partial<CardTheme>): CardTheme {
  const merged = { ...DEFAULT_CARD_THEME, ...theme };
  return {
    background: color(merged.background, DEFAULT_CARD_THEME.background),
    border: color(merged.border, DEFAULT_CARD_THEME.border),
    title: color(merged.title, DEFAULT_CARD_THEME.title),
    text: color(merged.text, DEFAULT_CARD_THEME.text),
    muted: color(merged.muted, DEFAULT_CARD_THEME.muted),
    accent: color(merged.accent, DEFAULT_CARD_THEME.accent),
  };
}

function frame(width: number, height: number, theme: CardTheme, body: string): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">`,
    `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="10" fill="${theme.background}" stroke="${theme.border}" />`,
    body,
    `</svg>`,
  ].join("");
}

/**
 * Two-column stats card. Values are plain strings so callers decide how to
 * format large numbers; the card never invents data.
 */
export function renderStatsCard(options: {
  username: string;
  items: StatItem[];
  theme?: Partial<CardTheme>;
}): string {
  const theme = themeOf(options.theme);
  const columns = Math.min(2, Math.max(1, options.items.length));
  const rows = Math.ceil(options.items.length / columns);
  const width = columns === 2 ? 495 : 300;
  const height = 60 + rows * 42;
  const columnWidth = (width - 60) / columns;

  const cells = options.items.map((item, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = 30 + column * columnWidth;
    const y = 78 + row * 42;
    return [
      `<text x="${x}" y="${y}" fill="${theme.muted}" font-family="Segoe UI,Helvetica,Arial,sans-serif" font-size="12">${escapeXml(item.label)}</text>`,
      `<text x="${x}" y="${y + 20}" fill="${theme.title}" font-family="Segoe UI,Helvetica,Arial,sans-serif" font-size="16" font-weight="600">${escapeXml(String(item.value))}</text>`,
    ].join("");
  });

  const header = `<text x="30" y="38" fill="${theme.accent}" font-family="Segoe UI,Helvetica,Arial,sans-serif" font-size="14" font-weight="600">GitHub stats · ${escapeXml(options.username)}</text>`;
  return frame(width, height, theme, header + cells.join(""));
}

/**
 * Language distribution card. Percentages are rendered as provided (the caller
 * normalises them) and are clamped to 0–100 so the bars always fit.
 */
export function renderLanguagesCard(options: {
  username: string;
  languages: LanguageSlice[];
  theme?: Partial<CardTheme>;
}): string {
  const theme = themeOf(options.theme);
  const slices = options.languages.slice(0, 6);
  const width = 495;
  const height = 70 + Math.max(1, slices.length) * 28;
  const barWidth = width - 60;

  const lines = slices.map((slice, index) => {
    const percent = Math.max(0, Math.min(100, Number.isFinite(slice.percent) ? slice.percent : 0));
    const y = 74 + index * 28;
    const filled = Math.round((barWidth * percent) / 100);
    return [
      `<text x="30" y="${y}" fill="${theme.text}" font-family="Segoe UI,Helvetica,Arial,sans-serif" font-size="12">${escapeXml(slice.name)}</text>`,
      `<text x="${width - 30}" y="${y}" text-anchor="end" fill="${theme.muted}" font-family="Segoe UI,Helvetica,Arial,sans-serif" font-size="12">${percent.toFixed(1)}%</text>`,
      `<rect x="30" y="${y + 6}" width="${barWidth}" height="6" rx="3" fill="${theme.border}" />`,
      `<rect x="30" y="${y + 6}" width="${filled}" height="6" rx="3" fill="${color(slice.color, theme.accent)}" />`,
    ].join("");
  });

  const header = `<text x="30" y="38" fill="${theme.accent}" font-family="Segoe UI,Helvetica,Arial,sans-serif" font-size="14" font-weight="600">Top languages · ${escapeXml(options.username)}</text>`;
  const empty = slices.length
    ? ""
    : `<text x="30" y="80" fill="${theme.muted}" font-family="Segoe UI,Helvetica,Arial,sans-serif" font-size="12">No public repository language data.</text>`;
  return frame(width, height, theme, header + empty + lines.join(""));
}
