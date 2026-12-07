import { headers } from "next/headers";
import { serializeJsonLd, type JsonLdObject } from "@/lib/seo";

/**
 * Renders one JSON-LD block. Scripts are server-rendered, so crawlers see the
 * structured data in the initial HTML without executing client JavaScript.
 *
 * The nonce comes from the middleware: an inline script without it would be
 * blocked by the Content-Security-Policy.
 */
export async function JsonLd({ data }: { data: JsonLdObject }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <script
      type="application/ld+json"
      nonce={nonce}
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
