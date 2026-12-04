"use client";

import { useState } from "react";
import { Loader2, Sparkles, Wand2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Markdown } from "@/components/markdown";

type Tone = "professional" | "friendly" | "concise" | "playful";

export function AiGeneratorDialog({
  onGenerated,
  context = "readme",
}: {
  onGenerated: (markdown: string) => void;
  context?: "readme" | "about";
}) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState("");
  const [skills, setSkills] = useState("");
  const [highlights, setHighlights] = useState("");
  const [tone, setTone] = useState<Tone>("professional");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);

  async function generate(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setDraft(null);

    try {
      const response = await fetch("/api/ai/readme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, skills, highlights, tone }),
      });
      const data = (await response.json()) as { markdown?: string; error?: string };
      if (!response.ok || !data.markdown) {
        setError(data.error ?? "The generator failed. Try again.");
        return;
      }
      setDraft(data.markdown);
    } catch {
      setError("Network error while contacting the AI provider.");
    } finally {
      setPending(false);
    }
  }

  function useDraft() {
    if (!draft) return;
    onGenerated(draft);
    setOpen(false);
    setDraft(null);
  }

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
        <Wand2 /> AI draft
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="size-4 text-accent" /> AI profile generator
            </DialogTitle>
            <DialogDescription>
              Describe what you do and the model writes a structured Markdown draft. Review it
              before publishing — nothing is sent to GitHub automatically.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={generate} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ai-role">Your role</Label>
                <Input
                  id="ai-role"
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  placeholder="Full-stack engineer"
                  required
                  maxLength={120}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ai-tone">Tone</Label>
                <select
                  id="ai-tone"
                  value={tone}
                  onChange={(event) => setTone(event.target.value as Tone)}
                  className="input-base h-10 cursor-pointer"
                >
                  <option value="professional">Professional</option>
                  <option value="friendly">Friendly</option>
                  <option value="concise">Concise</option>
                  <option value="playful">Playful</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ai-skills">Skills & technologies</Label>
              <Input
                id="ai-skills"
                value={skills}
                onChange={(event) => setSkills(event.target.value)}
                placeholder="TypeScript, React, PostgreSQL, Rust"
                required
                maxLength={500}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ai-highlights">Highlights (optional)</Label>
              <Textarea
                id="ai-highlights"
                value={highlights}
                onChange={(event) => setHighlights(event.target.value)}
                placeholder="Maintainer of two OSS libraries, 8 years of experience, interested in developer tooling."
                maxLength={1000}
                rows={3}
              />
            </div>

            {error && <p className="text-xs text-danger">{error}</p>}

            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] text-muted">
                5 generations per minute · {context === "about" ? "About section" : "README"} output
              </p>
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
                {pending ? "Writing…" : "Generate draft"}
              </Button>
            </div>
          </form>

          {draft && (
            <div className="space-y-3">
              <p className="text-xs font-medium">Draft preview</p>
              <div className="max-h-64 overflow-y-auto rounded-lg border border-border bg-[#0D1117] p-4">
                <Markdown content={draft} />
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setDraft(null)}>
                  Discard
                </Button>
                <Button type="button" onClick={useDraft}>
                  Use this draft
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
