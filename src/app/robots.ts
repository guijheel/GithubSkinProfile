import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  const isPreview =
    process.env.VERCEL_ENV === "preview" ||
    process.env.NODE_ENV !== "production" ||
    /localhost|127\.0\.0\.1/.test(base);

  // Never let a preview deployment, a local build or a misconfigured APP_URL
  // compete with the production domain in search results.
  if (isPreview) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // /login stays crawlable so its noindex meta tag can be seen.
        disallow: ["/dashboard", "/api"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
