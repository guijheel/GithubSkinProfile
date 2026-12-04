"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bold,
  Code,
  Eye,
  Heading1,
  Heading2,
  Image as ImageIcon,
  Link2,
  List,
  Loader2,
  Minus,
  Pencil,
  Save,
  SeparatorHorizontal,
  Sparkles,
  Table,
} from "lucide-react";
import { toast } from "sonner";
import { GithubPreview } from "@/components/github-preview";
import { AiGeneratorDialog } from "@/components/editor/ai-generator-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { SkinConfig } from "@/lib/skin/schema";
import { renderReadme } from "@/lib/skin/render";
import { updateSkin } from "@/server/actions/skins";
import { cn } from "@/lib/utils";

type BuilderSkin = {
  id: string;
  name: string;
  description: string | null;
  config: SkinConfig;
  isActive: boolean;
};

type BuilderProfile = {
  username: string;
  name: string | null;
  avatar: string | null;
  bio: string | null;
  location: string | null;
  blog: string | null;
  email: string | null;
};

const SNIPPETS: { label: string; icon: typeof Bold; before: string; after: string; placeholder: string }[] = [
  { label: "H1", icon: Heading1, before: "# ", after: "", placeholder: "Heading" },
  { label: "H2", icon: Heading2, before: "## ", after: "", placeholder: "Section" },
  { label: "Bold", icon: Bold, before: "**", after: "**", placeholder: "bold text" },
  { label: "Link", icon: Link2, before: "[", after: "](https://example.com)", placeholder: "link label" },
  {
    label: "Image",
    icon: ImageIcon,
    before: "![",
    after: "](https://example.com/image.png)",
    placeholder: "alt text",
  },
  {
    label: "Badge",
    icon: Sparkles,
    before: "",
    after: "",
    placeholder: "",
  },
  {
    label: "Table",
    icon: Table,
    before: "| Column A | Column B |\n| --- | --- |\n| ",
    after: " |  |",
    placeholder: "value",
  },
  { label: "List", icon: List, before: "- ", after: "", placeholder: "item" },
  { label: "Quote", icon: SeparatorHorizontal, before: "> ", after: "", placeholder: "quote" },
  { label: "Code", icon: Code, before: "```bash\n", after: "\n```", placeholder: "echo hello" },
  { label: "Divider", icon: Minus, before: "\n---\n", after: "", placeholder: "" },
];

const BADGE_SNIPPET =
  '<img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />';

export function ReadmeBuilder({
  skins,
  initialSkinId,
  profile,
}: {
  skins: BuilderSkin[];
  initialSkinId: string | null;
  profile: BuilderProfile;
}) {
  const router = useRouter();
  const initial = skins.find((skin) => skin.id === initialSkinId) ?? skins[0];
  const [selectedId, setSelectedId] = useState(initial?.id ?? "");
  const selected = skins.find((skin) => skin.id === selectedId) ?? initial;
  const [markdown, setMarkdown] = useState(selected?.config.customMarkdown ?? "");
  const [savedMarkdown, setSavedMarkdown] = useState(selected?.config.customMarkdown ?? "");
  const [pending, setPending] = useState(false);
  const [mobileView, setMobileView] = useState<"editor" | "preview">("editor");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const dirty = markdown !== savedMarkdown;

  const readme = useMemo(() => {
    if (!selected) return "";
    return renderReadme(
      { ...selected.config, customMarkdown: markdown },
      {
        username: profile.username,
        name: profile.name,
        avatar: profile.avatar,
        bio: profile.bio,
        location: profile.location,
        blog: profile.blog,
        email: profile.email,
      },
    );
  }, [markdown, selected, profile]);

  function switchSkin(id: string) {
    if (id === selectedId) return;
    if (dirty && !window.confirm("Discard unsaved changes?")) return;
    const next = skins.find((skin) => skin.id === id);
    if (!next) return;
    setSelectedId(id);
    setMarkdown(next.config.customMarkdown);
    setSavedMarkdown(next.config.customMarkdown);
    router.replace(`/dashboard/readme-builder?skin=${id}`, { scroll: false });
  }

  function insert(before: string, after: string, placeholder: string) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const current = markdown;
    const selection = current.slice(start, end) || placeholder;
    const next = current.slice(0, start) + before + selection + after + current.slice(end);
    setMarkdown(next);
    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + before.length + selection.length + after.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  }

  async function save() {
    if (!selected) return;
    setPending(true);
    const response = await updateSkin({
      id: selected.id,
      name: selected.name,
      description: selected.description ?? "",
      config: { ...selected.config, customMarkdown: markdown },
    });
    setPending(false);
    if (!response.ok) {
      toast.error(response.error);
      return;
    }
    setSavedMarkdown(markdown);
    toast.success("README draft saved — publish from the editor");
    router.refresh();
  }

  if (!selected) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-12 text-center">
        <p className="text-sm text-muted">Create a skin first to use the README builder.</p>
        <Button asChild className="mt-4" variant="secondary">
          <Link href="/dashboard/skins">My skins</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-accent">Markdown</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">README Builder</h1>
          <p className="mt-1.5 text-sm text-muted">
            Write free-form Markdown appended to your generated README. The preview is rendered
            exactly like GitHub.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedId}
            onChange={(event) => switchSkin(event.target.value)}
            className="input-base h-10 w-auto max-w-[220px] cursor-pointer"
            aria-label="Skin to edit"
          >
            {skins.map((skin) => (
              <option key={skin.id} value={skin.id}>
                {skin.name}
                {skin.isActive ? " (active)" : ""}
              </option>
            ))}
          </select>
          <AiGeneratorDialog
            onGenerated={(generated) => {
              setMarkdown(generated);
              toast.success("AI draft loaded — edit, then save");
            }}
          />
          <Button type="button" onClick={save} disabled={pending || !dirty}>
            {pending ? <Loader2 className="animate-spin" /> : <Save />}
            {dirty ? "Save draft" : "Saved"}
          </Button>
          <Button asChild variant="secondary">
            <Link href={`/dashboard/editor/${selected.id}`}>
              <Pencil /> Skin editor
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-2">
        {SNIPPETS.map((snippet) => (
          <button
            key={snippet.label}
            type="button"
            onClick={() =>
              snippet.label === "Badge"
                ? setMarkdown((value) => `${value}${value ? "\n" : ""}${BADGE_SNIPPET}\n`)
                : insert(snippet.before, snippet.after, snippet.placeholder)
            }
            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] text-muted transition hover:bg-white/5 hover:text-foreground"
            title={snippet.label}
          >
            <snippet.icon className="size-3.5" /> {snippet.label}
          </button>
        ))}
        <span className="ml-auto flex items-center gap-1.5 text-[10px] text-[#7A7A85]">
          <Badge variant="default">Markdown</Badge> GitHub-flavoured
        </span>
      </div>

      <div className="flex gap-1 rounded-lg border border-border bg-surface p-1 lg:hidden">
        {(["editor", "preview"] as const).map((view) => (
          <button
            key={view}
            type="button"
            onClick={() => setMobileView(view)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium capitalize",
              mobileView === view ? "bg-[#242429] text-foreground" : "text-muted",
            )}
            aria-pressed={mobileView === view}
          >
            {view === "editor" ? <Pencil className="size-3.5" /> : <Eye className="size-3.5" />}
            {view}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className={cn("space-y-2", mobileView === "preview" && "hidden lg:block")}>
          <div className="flex items-center justify-between px-1 text-[11px] text-muted">
            <span>custom-markdown.md</span>
            <span>{markdown.length} chars{dirty ? " · unsaved" : ""}</span>
          </div>
          <Textarea
            ref={textareaRef}
            value={markdown}
            onChange={(event) => setMarkdown(event.target.value)}
            rows={26}
            className="min-h-[560px] resize-y font-mono text-[12.5px] leading-relaxed"
            placeholder={"## Latest projects\n\n- **skin-studio** — this app\n- **dotfiles** — my setup\n\n> Currently learning Rust"}
            aria-label="README Markdown"
            spellCheck={false}
          />
        </div>

        <div className={cn("space-y-2", mobileView === "editor" && "hidden lg:block")}>
          <div className="flex items-center justify-between px-1 text-[11px] text-muted">
            <span className="flex items-center gap-1.5">
              <Eye className="size-3.5" /> Live preview
            </span>
            <span>github.com/{profile.username}</span>
          </div>
          <div className="max-h-[600px] overflow-y-auto rounded-2xl border border-border bg-[#0D1117] p-2">
            <GithubPreview
              profile={{
                username: profile.username,
                name: profile.name ?? profile.username,
                avatar:
                  profile.avatar ?? `https://avatars.githubusercontent.com/${profile.username}`,
                bio: profile.bio ?? "",
                location: profile.location ?? "",
                followers: 128,
                following: 42,
                repos: 24,
              }}
              readme={readme}
            />
          </div>
          <details className="rounded-xl border border-border bg-card">
            <summary className="cursor-pointer px-4 py-3 text-xs text-muted">
              View raw README Markdown
            </summary>
            <div className="max-h-64 overflow-y-auto border-t border-border p-4">
              <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#D4D4D8]">
                {readme}
              </pre>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
