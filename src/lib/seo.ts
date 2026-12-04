/**
 * Single source of truth for indexable URLs and JSON-LD.
 *
 * Only facts that exist in the product are emitted: no ratings, prices,
 * addresses, search actions or social profiles are invented. Optional values
 * (the repository URL) are omitted rather than filled with placeholders.
 */

export const SITE_NAME = "GitSkin";
export const SITE_TAGLINE = "Your GitHub. Your Identity.";
export const SITE_DESCRIPTION =
  "Design your GitHub profile visually, preview it live, and publish a polished README in one click. Open source and built for developers.";

export type JsonLdObject = Record<string, unknown>;

const FALLBACK_URL = "http://localhost:3000";

export function getSiteUrl(raw = process.env.APP_URL): string {
  const value = raw?.trim();
  if (!value) return FALLBACK_URL;

  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return FALLBACK_URL;
    return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return FALLBACK_URL;
  }
}

export function absoluteUrl(path: string, base = getSiteUrl()): string {
  if (!path || path === "/") return `${base}/`;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function buildSiteGraph(
  base = getSiteUrl(),
  repository: string | null = null,
): JsonLdObject {
  const organizationId = `${base}/#organization`;
  const websiteId = `${base}/#website`;

  const organization: JsonLdObject = {
    "@type": "Organization",
    "@id": organizationId,
    name: SITE_NAME,
    url: `${base}/`,
    description: SITE_DESCRIPTION,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl("/branding/icon-512.png", base),
      width: 512,
      height: 512,
    },
  };

  if (repository) organization.sameAs = [repository];

  return {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: `${base}/`,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        inLanguage: "en",
        publisher: { "@id": organizationId },
      },
    ],
  };
}

export function buildSoftwareApplication(base = getSiteUrl()): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    url: `${base}/`,
    description: SITE_DESCRIPTION,
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    license: "https://opensource.org/license/mit",
    publisher: { "@id": `${base}/#organization` },
  };
}

export function buildFaqPage(
  items: Array<{ question: string; answer: string }>,
): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function buildTechArticle(
  input: { headline: string; description: string; path: string },
  base = getSiteUrl(),
): JsonLdObject {
  const url = absoluteUrl(input.path, base);
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: input.headline,
    description: input.description,
    url,
    mainEntityOfPage: url,
    inLanguage: "en",
    author: { "@id": `${base}/#organization` },
    publisher: { "@id": `${base}/#organization` },
    isPartOf: { "@id": `${base}/#website` },
  };
}

/** Escapes the sequence that could terminate a JSON-LD script element. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
