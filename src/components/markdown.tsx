import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import { demoteReadmeH1 } from "@/lib/markdown/demote-h1";
import { cn } from "@/lib/utils";

/**
 * GitHub-flavoured Markdown renderer with sanitisation.
 * Raw HTML is allowed because profile READMEs rely on <div align="center"> and
 * <img>, but everything is sanitised against a GitHub-like schema.
 */
const schema = {
  ...defaultSchema,
  // GitHub renders layout tables in profile READMEs; keep the preview faithful.
  tagNames: [...new Set([...(defaultSchema.tagNames ?? []), "table", "thead", "tbody", "tr", "td", "th"])],
  attributes: {
    ...defaultSchema.attributes,
    table: ["align", "width", "border", "cellpadding", "cellspacing"],
    td: ["align", "valign", "width", "colspan", "rowspan"],
    th: ["align", "valign", "width", "colspan", "rowspan"],
    img: [...(defaultSchema.attributes?.img ?? []), "width", "height", "align"],
    div: [...(defaultSchema.attributes?.div ?? []), ["align", "center", "left", "right"]],
    p: [...(defaultSchema.attributes?.p ?? []), ["align", "center", "left", "right"]],
    a: [...(defaultSchema.attributes?.a ?? []), "target", "rel"],
  },
  protocols: {
    ...defaultSchema.protocols,
    href: ["http", "https", "mailto"],
  },
};

export function Markdown({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  return (
    <div className={cn("markdown-body", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, schema], demoteReadmeH1]}
        components={{
          img: ({ node: _node, ...props }) => (
            // eslint-disable-next-line @next/next/no-img-element -- remote README/avatar images have no intrinsic size and must not go through the image optimizer
            <img {...props} loading="lazy" alt={props.alt ?? ""} referrerPolicy="no-referrer" />
          ),
          a: ({ node: _node, ...props }) => (
            <a {...props} target="_blank" rel="noreferrer noopener" />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
