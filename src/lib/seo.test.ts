import { describe, expect, it } from "vitest";
import {
  SITE_DESCRIPTION,
  absoluteUrl,
  buildFaqPage,
  buildSiteGraph,
  buildSoftwareApplication,
  buildTechArticle,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";

describe("SEO helpers", () => {
  it("normalises APP_URL and strips trailing slashes", () => {
    expect(getSiteUrl("https://gitskin.example/")).toBe("https://gitskin.example");
    expect(getSiteUrl("https://gitskin.example/app/")).toBe(
      "https://gitskin.example/app",
    );
    expect(getSiteUrl("not a url")).toBe("http://localhost:3000");
    expect(getSiteUrl("")).toBe("http://localhost:3000");
  });

  it("builds absolute URLs without duplicate slashes", () => {
    expect(absoluteUrl("/", "https://gitskin.example")).toBe(
      "https://gitskin.example/",
    );
    expect(absoluteUrl("/docs", "https://gitskin.example")).toBe(
      "https://gitskin.example/docs",
    );
  });

  it("emits an Organization and WebSite graph with stable ids", () => {
    const graph = buildSiteGraph("https://gitskin.example", "https://github.com/a/b");
    const nodes = graph["@graph"] as Array<Record<string, unknown>>;
    const [organization, website] = nodes;
    expect(nodes).toHaveLength(2);
    expect(organization?.["@id"]).toBe("https://gitskin.example/#organization");
    expect(organization?.sameAs).toEqual(["https://github.com/a/b"]);
    expect(website?.["@id"]).toBe("https://gitskin.example/#website");
    expect(website?.publisher).toEqual({
      "@id": "https://gitskin.example/#organization",
    });
  });

  it("omits sameAs when no repository is configured", () => {
    const graph = buildSiteGraph("https://gitskin.example", null);
    const nodes = graph["@graph"] as Array<Record<string, unknown>>;
    expect(nodes[0]).not.toHaveProperty("sameAs");
  });

  it("describes the free software without invented ratings", () => {
    const app = buildSoftwareApplication("https://gitskin.example");
    expect(app.applicationCategory).toBe("DeveloperApplication");
    expect(app.offers).toEqual({
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    });
    expect(app).not.toHaveProperty("aggregateRating");
    expect(app.description).toBe(SITE_DESCRIPTION);
  });

  it("maps visible FAQ entries to questions", () => {
    const faq = buildFaqPage([
      { question: "Is it free?", answer: "The core editor is free." },
    ]);
    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity).toEqual([
      {
        "@type": "Question",
        name: "Is it free?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The core editor is free.",
        },
      },
    ]);
  });

  it("builds a TechArticle linked to the site graph", () => {
    const article = buildTechArticle(
      {
        headline: "GitSkin documentation",
        description: "Setup and publishing.",
        path: "/docs",
      },
      "https://gitskin.example",
    );
    expect(article.url).toBe("https://gitskin.example/docs");
    expect(article.isPartOf).toEqual({
      "@id": "https://gitskin.example/#website",
    });
  });

  it("escapes characters that could close the JSON-LD script", () => {
    const serialized = serializeJsonLd({ text: "</script><script>alert(1)" });
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script>");
    expect(JSON.parse(serialized).text).toBe("</script><script>alert(1)");
  });
});
