"use client";

import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { GithubPreview } from "@/components/github-preview";
import { SKIN_TEMPLATES, DEMO_PROFILE } from "@/lib/skin/templates";
import { renderReadme } from "@/lib/skin/render";
import { cn } from "@/lib/utils";

const DEMO_IDS = ["midnight-purple", "cyberpunk", "minimal-developer", "professional-developer"];

export function LiveDemo() {
  const templates = SKIN_TEMPLATES.filter((template) => DEMO_IDS.includes(template.id));
  const [activeId, setActiveId] = useState(DEMO_IDS[0] ?? "midnight-purple");
  const active = templates.find((template) => template.id === activeId) ?? templates[0];

  const readme = useMemo(() => {
    if (!active) return "";
    const config = {
      ...active.config,
      identity: {
        ...active.config.identity,
        displayName: "Jordan Rivera",
        socials: [
          { platform: "github" as const, url: "https://github.com/octocat" },
          { platform: "x" as const, url: "https://x.com/octocat" },
          { platform: "linkedin" as const, url: "https://linkedin.com/in/octocat" },
        ],
      },
    };
    return renderReadme(config, DEMO_PROFILE);
  }, [active]);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface/60 p-2 shadow-[0_40px_120px_-60px_rgba(124,92,252,0.6)] backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5">
        <div className="flex items-center gap-2 text-xs text-muted">
          <Sparkles className="size-3.5 text-accent" />
          Interactive demo — pick a skin, watch it render
        </div>
        <div className="flex flex-wrap gap-1.5">
          {templates.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => setActiveId(template.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-[11px] font-medium transition",
                activeId === template.id
                  ? "border-accent/50 bg-accent/15 text-white"
                  : "border-border bg-white/[0.02] text-muted hover:border-[#3F3F46] hover:text-foreground",
              )}
              aria-pressed={activeId === template.id}
            >
              {template.name}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-[#0D1117]">
        <GithubPreview
          profile={{
            username: "jordanrivera",
            name: "Jordan Rivera",
            avatar: DEMO_PROFILE.avatar,
            bio: "Full-stack engineer building tools for developers.",
            location: "Berlin, Germany",
            followers: 1240,
            following: 86,
            repos: 38,
          }}
          readme={readme}
          compact
        />
      </div>
    </div>
  );
}
