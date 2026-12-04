import { serializeJsonLd, type JsonLdObject } from "@/lib/seo";

/**
 * Renders one JSON-LD block. Scripts are server-rendered, so crawlers see the
 * structured data in the initial HTML without executing client JavaScript.
 */
export function JsonLd({ data }: { data: JsonLdObject }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
