import type { Element, Root } from "hast";

/**
 * README previews are embedded in pages that already own the document H1.
 * Demote every README H1 (Markdown or raw HTML) to an H2 while keeping its
 * GitHub-like size through the `markdown-heading-1` class.
 */
export function demoteReadmeH1() {
  return (tree: Root) => {
    const walk = (node: Root | Element) => {
      if (node.type === "element" && node.tagName === "h1") {
        node.tagName = "h2";
        const current = node.properties?.className;
        const classes = Array.isArray(current)
          ? current
          : typeof current === "string"
            ? [current]
            : [];
        node.properties = {
          ...node.properties,
          className: [...classes, "markdown-heading-1"],
        };
      }

      if ("children" in node) {
        for (const child of node.children) {
          if (child.type === "element") walk(child);
        }
      }
    };

    walk(tree);
  };
}
