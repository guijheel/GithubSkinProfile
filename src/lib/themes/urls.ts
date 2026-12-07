/** Client-safe helpers for theme URLs. */
export function themeExportUrl(
  themeSource: string,
  format: "json" | "zip" | "tokens",
) {
  return `/api/themes/${encodeURIComponent(themeSource)}/export?format=${format}`;
}

export function themeBuilderUrl(id: string) {
  return `/dashboard/themes/${id}`;
}

export function themePublicUrl(slug: string) {
  return `/theme/${slug}`;
}
