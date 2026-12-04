"use client";

import { ArrowUp } from "lucide-react";

/** Smooth scroll to the top, falling back to an instant jump when the user asked for reduced motion. */
export function BackToTop({ label }: { label: string }) {
  function scrollToTop() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  return (
    <button
      type="button"
      onClick={scrollToTop}
      className="inline-flex items-center gap-1.5 rounded-md text-xs text-muted transition hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {label}
      <ArrowUp className="size-3.5" aria-hidden="true" />
    </button>
  );
}
