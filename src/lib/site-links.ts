/**
 * Footer link configuration.
 *
 * No payment, sponsor or repository URL is hardcoded: an unset (or invalid)
 * URL hides the related link instead of shipping a dead or invented target.
 * The Buy Me a Coffee URL accepts the Next.js public variable, a server-only
 * variable and the Vite-style name used in the feature brief.
 */

export type SiteLinks = {
  repository: string | null;
  sponsor: string | null;
  coffee: string | null;
};

function read(name: string) {
  const value = process.env[name];
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

function httpUrl(...names: string[]): string | null {
  for (const name of names) {
    const raw = read(name);
    if (!raw) continue;
    try {
      const url = new URL(raw);
      if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
    } catch {
      // Invalid values are ignored; the corresponding link stays hidden.
    }
  }
  return null;
}

export function getSiteLinks(): SiteLinks {
  const repository = httpUrl(
    "NEXT_PUBLIC_GITHUB_REPO_URL",
    "GITHUB_REPO_URL",
    "GITHUB_REPOSITORY_URL",
  );

  return {
    repository: repository ? repository.replace(/\/$/, "") : null,
    sponsor: httpUrl("NEXT_PUBLIC_GITHUB_SPONSORS_URL", "GITHUB_SPONSORS_URL"),
    coffee: httpUrl("NEXT_PUBLIC_BUYMEACOFFEE_URL", "BUYMEACOFFEE_URL", "VITE_BUYMEACOFFEE_URL"),
  };
}
