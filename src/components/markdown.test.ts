import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Markdown } from "@/components/markdown";
import { renderReadme } from "@/lib/skin/render";
import { DEMO_PROFILE, SKIN_TEMPLATES } from "@/lib/skin/templates";

// The component is compiled with the classic JSX runtime inside Vitest.
Object.assign(globalThis, { React });

function render(content: string) {
  return renderToStaticMarkup(createElement(Markdown, { content }));
}

describe("Markdown", () => {
  it("does not emit a second H1 for Markdown headings", () => {
    const html = render("# Hi\n\nBody");
    expect(html).not.toContain("<h1");
    expect(html).toContain("markdown-heading-1");
  });

  it("demotes raw HTML headings too", () => {
    const html = render('<div align="center">\n<h1>Hi</h1>\n</div>');
    expect(html).not.toContain("<h1");
    expect(html).toContain("markdown-heading-1");
  });

  it("demotes the H1 of a generated landing demo README", () => {
    const template = SKIN_TEMPLATES[0];
    expect(template).toBeDefined();
    const readme = renderReadme(template!.config, DEMO_PROFILE);
    const html = render(readme);
    expect(html).not.toContain("<h1");
    expect(html).toContain("markdown-heading-1");
  });
});
