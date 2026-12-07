"use client";

import { useState } from "react";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Renders the real generated GitHub Pages document (same HTML/CSS as the zip
 * export) inside a sandboxed iframe, at desktop or mobile width.
 */
export function ThemeSitePreview({
  standalone,
  label,
  className,
}: {
  standalone: string;
  label: string;
  className?: string;
}) {
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-[#0B0B0E]", className)}>
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <p className="text-[11px] text-muted">
          Generated Pages site · no JavaScript · {device}
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => {
              setDevice("desktop");
              setReloadKey((key) => key + 1);
            }}
            aria-pressed={device === "desktop"}
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] transition",
              device === "desktop" ? "bg-white/[0.08] text-foreground" : "text-muted hover:text-foreground",
            )}
          >
            <Monitor className="size-3.5" /> Desktop
          </button>
          <button
            type="button"
            onClick={() => {
              setDevice("tablet");
              setReloadKey((key) => key + 1);
            }}
            aria-pressed={device === "tablet"}
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] transition",
              device === "tablet" ? "bg-white/[0.08] text-foreground" : "text-muted hover:text-foreground",
            )}
          >
            <Tablet className="size-3.5" /> Tablet
          </button>
          <button
            type="button"
            onClick={() => {
              setDevice("mobile");
              setReloadKey((key) => key + 1);
            }}
            aria-pressed={device === "mobile"}
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] transition",
              device === "mobile" ? "bg-white/[0.08] text-foreground" : "text-muted hover:text-foreground",
            )}
          >
            <Smartphone className="size-3.5" /> Mobile
          </button>
        </div>
      </div>
      <div className="flex justify-center bg-[#08080A] p-3">
        <iframe
          key={`${device}-${reloadKey}`}
          title={`${label} — static site preview`}
          srcDoc={standalone}
          // Empty sandbox: the Pages site is static, so the preview never needs
          // scripts, forms or same-origin access. It also inherits the parent
          // policy, which blocks scripts in srcdoc documents.
          sandbox=""
          referrerPolicy="no-referrer"
          loading="lazy"
          className={cn(
            "h-[560px] rounded-xl border border-border bg-white transition-[width] duration-300",
            device === "mobile" ? "w-[390px]" : device === "tablet" ? "w-[760px]" : "w-full",
          )}
        />
      </div>
    </div>
  );
}
