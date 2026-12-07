"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { TemplateThumbnail } from "@/components/template-thumbnail";
import { GithubPreview } from "@/components/github-preview";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { renderReadme } from "@/lib/skin/render";
import { DEMO_PROFILE, type SkinTemplate } from "@/lib/skin/templates";
import { createSkin } from "@/server/actions/skins";

export function TemplateCard({ template }: { template: SkinTemplate }) {
  const router = useRouter();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const readme = renderReadme(template.config, DEMO_PROFILE);

  async function useTemplate() {
    setPending(true);
    const response = await createSkin({ name: template.name, templateId: template.id });
    setPending(false);
    if (!response.ok) {
      toast.error(response.error);
      return;
    }
    toast.success(`“${template.name}” added to your skins`);
    setPreviewOpen(false);
    router.push(`/dashboard/editor/${response.data?.id}`);
  }

  return (
    <>
      <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition duration-300 hover:-translate-y-0.5 hover:border-[#4A4A55] hover:shadow-[0_24px_60px_-35px_rgba(124,92,252,0.55)]">
        <span
          aria-hidden="true"
          className="absolute inset-x-6 top-0 z-10 h-px opacity-70"
          style={{ background: `linear-gradient(90deg, transparent, ${template.config.theme.accent}, transparent)` }}
        />
        <div className="relative overflow-hidden">
          <TemplateThumbnail
            template={template}
            className="h-44 transition duration-500 group-hover:scale-[1.025] sm:h-48"
          />
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="absolute inset-0 grid place-items-center bg-black/0 transition group-hover:bg-black/25 focus-visible:bg-black/25 focus-visible:outline-none"
            aria-label={`Preview ${template.name}`}
          >
            <span className="flex translate-y-1 items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-3 py-1.5 text-[11px] font-medium text-white opacity-0 shadow-lg backdrop-blur transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100">
              <Eye className="size-3.5" /> Live preview
            </span>
          </button>
        </div>
        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold">{template.name}</h3>
              <p className="mt-0.5 text-[10px] uppercase tracking-wider text-[#7A7A85]">
                {template.config.theme.mode === "light" ? "Light README" : "Dark README"} · {template.config.techStack.length} techs
              </p>
            </div>
            <Badge className="shrink-0">{template.category}</Badge>
          </div>
          <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-muted">
            {template.description}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-2 gap-y-1">
            {template.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-[#8A8A95]">
                #{tag}
              </span>
            ))}
          </div>
          <div className="mt-auto flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <div className="flex -space-x-1">
                {[
                  template.config.theme.accent,
                  template.config.theme.badge,
                  template.config.theme.background,
                  template.config.theme.text,
                ].map((color, index) => (
                  <span
                    key={`${color}-${index}`}
                    className="size-3.5 rounded-full border border-black/40 ring-1 ring-white/10"
                    style={{ background: color }}
                  />
                ))}
              </div>
              <span className="text-[9px] uppercase tracking-wider text-[#6F6F7A]">Palette</span>
            </div>
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full px-2 sm:w-auto"
                onClick={() => setPreviewOpen(true)}
              >
                <Eye /> Preview
              </Button>
              <Button
                type="button"
                size="sm"
                className="w-full px-2 sm:w-auto"
                onClick={useTemplate}
                disabled={pending}
              >
                {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
                Use template
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto p-0">
          <div className="p-4 pb-2 sm:p-6 sm:pb-2">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {template.name}
                <Badge>{template.category}</Badge>
              </DialogTitle>
              <DialogDescription>{template.description}</DialogDescription>
            </DialogHeader>
          </div>
          <div className="max-h-[62vh] overflow-y-auto bg-[#0D1117] px-2 pb-4 sm:px-4">
            <GithubPreview
              profile={{
                username: DEMO_PROFILE.username,
                name: "The Octocat",
                avatar: DEMO_PROFILE.avatar,
                bio: template.config.identity.bio || DEMO_PROFILE.bio,
                location: DEMO_PROFILE.location,
                followers: 1024,
                following: 64,
                repos: 38,
              }}
              readme={readme}
              compact
            />
          </div>
          <DialogFooter className="flex-col-reverse gap-2 px-4 pb-4 sm:flex-row sm:justify-end sm:px-6 sm:pb-6">
            <Button type="button" variant="ghost" onClick={() => setPreviewOpen(false)}>
              Close
            </Button>
            <Button type="button" onClick={useTemplate} disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : <Check />} Use this template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
