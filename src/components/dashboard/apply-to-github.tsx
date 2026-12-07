"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Loader2,
  Rocket,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Markdown } from "@/components/markdown";
import { Github } from "@/components/icons/github-icon";
import { cn } from "@/lib/utils";
import { prepareDeployment, applyDeployment, type DeploymentPreview } from "@/server/actions/deploy";

type Result = { commitUrl: string; commitSha: string; repoUrl: string; repository: string };

export function ApplyToGithub({
  skinId,
  label = "Apply to GitHub",
  size = "md",
  variant = "primary",
  className,
  iconOnly = false,
  disabled = false,
  openSignal = 0,
}: {
  skinId: string;
  label?: string;
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "secondary" | "outline";
  className?: string;
  iconOnly?: boolean;
  disabled?: boolean;
  /** Increment to open the confirmation dialog (used by One-Click Sync). */
  openSignal?: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<DeploymentPreview | null>(null);
  const [createRepo, setCreateRepo] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [applying, setApplying] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [showRaw, setShowRaw] = useState(false);

  async function loadPreview() {
    setOpen(true);
    setLoading(true);
    setError(null);
    setPreview(null);
    setResult(null);
    setAcknowledged(false);
    setCreateRepo(false);

    const response = await prepareDeployment(skinId);
    setLoading(false);
    if (!response.ok || !response.data) {
      setError(response.ok ? "The preview was empty." : response.error);
      return;
    }
    setPreview(response.data);
    setCreateRepo(!response.data.repoExists);
  }

  async function apply() {
    if (!preview || !acknowledged) return;
    setApplying(true);
    setError(null);

    const response = await applyDeployment({
      skinId,
      expectedSha: preview.sha,
      createRepo,
      confirmed: true,
    });

    setApplying(false);
    if (!response.ok || !response.data) {
      setError(response.ok ? "The deployment returned no result." : response.error);
      return;
    }
    setResult(response.data);
    toast.success("README published to GitHub");
    router.refresh();
  }

  useEffect(() => {
    if (openSignal > 0) void loadPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loadPreview is recreated on every render; listing it would refetch in a loop, the signal is the only trigger.
  }, [openSignal]);

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        onClick={loadPreview}
        disabled={disabled}
        aria-label={iconOnly ? "Apply to GitHub" : undefined}
      >
        <Rocket />
        {!iconOnly && label}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Github className="size-4" /> Apply to GitHub
            </DialogTitle>
            <DialogDescription>
              Review the exact README that will be committed to your profile repository before
              anything is published.
            </DialogDescription>
          </DialogHeader>

          {loading && (
            <div className="space-y-3 py-6" aria-busy="true" aria-live="polite">
              <div className="skeleton h-4 w-2/3" />
              <div className="skeleton h-24 w-full" />
              <p className="flex items-center gap-2 text-xs text-muted">
                <Loader2 className="size-3.5 animate-spin" /> Reading your current README from
                GitHub…
              </p>
            </div>
          )}

          {error && !loading && (
            <div className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-xs leading-relaxed text-[#FCA5A5]">
              <p className="flex items-center gap-2 font-medium">
                <AlertTriangle className="size-4" /> Deployment blocked
              </p>
              <p className="mt-1.5">{error}</p>
              {error.toLowerCase().includes("not connected") && (
                <Link
                  href="/dashboard/integration"
                  className="mt-2 inline-flex items-center gap-1 text-accent hover:underline"
                >
                  Open GitHub integration <ArrowUpRight className="size-3" />
                </Link>
              )}
            </div>
          )}

          {result && (
            <div className="space-y-4 py-2">
              <div className="flex items-start gap-3 rounded-lg border border-success/30 bg-success/10 p-4">
                <CheckCircle2 className="mt-0.5 size-5 text-success" />
                <div>
                  <p className="text-sm font-medium text-success">Published successfully</p>
                  <p className="mt-1 text-xs text-muted">
                    README committed to {result.repository} as{" "}
                    <code className="rounded bg-black/30 px-1">{result.commitSha.slice(0, 7)}</code>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm">
                  <a href={result.repoUrl} target="_blank" rel="noreferrer">
                    View repository <ArrowUpRight />
                  </a>
                </Button>
                <Button asChild size="sm" variant="secondary">
                  <a href={result.commitUrl} target="_blank" rel="noreferrer">
                    View commit
                  </a>
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
                  Done
                </Button>
              </div>
            </div>
          )}

          {preview && !result && !loading && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md border border-border bg-[#0E0E11] px-2 py-1 font-mono text-[11px]">
                  {preview.repository}
                </span>
                <Badge variant={preview.repoExists ? "success" : "warning"}>
                  {preview.repoExists ? "Repository found" : "Repository missing"}
                </Badge>
                {preview.repoPrivate ? <Badge variant="warning">Private repo</Badge> : null}
                <Badge>{preview.branch}</Badge>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <DiffStat label="Added" value={`+${preview.diff.added}`} tone="success" />
                <DiffStat label="Removed" value={`-${preview.diff.removed}`} tone="danger" />
                <DiffStat label="Lines" value={String(preview.diff.nextLines)} />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-xs font-medium">
                    <FileText className="size-3.5 text-muted" /> README.md
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowRaw((value) => !value)}
                    className="text-[11px] text-muted underline-offset-4 hover:text-foreground hover:underline"
                  >
                    {showRaw ? "Rendered view" : "Raw Markdown"}
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto rounded-lg border border-border bg-[#0D1117] p-4">
                  {showRaw ? (
                    <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#D4D4D8]">
                      {preview.nextReadme}
                    </pre>
                  ) : (
                    <Markdown content={preview.nextReadme} />
                  )}
                </div>
              </div>

              {!preview.repoExists && (
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-3 text-xs leading-relaxed">
                  <input
                    type="checkbox"
                    checked={createRepo}
                    onChange={(event) => setCreateRepo(event.target.checked)}
                    className="mt-0.5 size-3.5 accent-[#F59E0B]"
                  />
                  <span>
                    <span className="font-medium text-[#FCD34D]">Create the profile repository</span>
                    <br />
                    <span className="text-muted">
                      {preview.repository} does not exist. I agree to create it as a public
                      repository.
                    </span>
                  </span>
                </label>
              )}

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-white/[0.02] p-3 text-xs leading-relaxed">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(event) => setAcknowledged(event.target.checked)}
                  className="mt-0.5 size-3.5 accent-[#7C5CFC]"
                />
                <span>
                  I understand this writes <code className="rounded bg-black/30 px-1">README.md</code>{" "}
                  to <strong>{preview.repository}</strong>. The previous version is backed up to my
                  version history.
                </span>
              </label>

              {preview.diff.unchanged && (
                <p className="flex items-center gap-2 text-xs text-[#FCD34D]">
                  <TriangleAlert className="size-3.5" /> The README already matches this skin — the
                  publish will be skipped.
                </p>
              )}

              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={apply}
                  disabled={
                    applying || !acknowledged || preview.diff.unchanged || (!preview.repoExists && !createRepo)
                  }
                >
                  {applying ? <Loader2 className="animate-spin" /> : <Rocket />}
                  {applying ? "Publishing…" : "Publish README"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function DiffStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "success" | "danger";
}) {
  return (
    <div className="rounded-lg border border-border bg-white/[0.02] px-3 py-2">
      <p className="text-[10px] uppercase tracking-wider text-muted">{label}</p>
      <p
        className={cn(
          "mt-0.5 text-sm font-semibold",
          tone === "success" && "text-success",
          tone === "danger" && "text-danger",
        )}
      >
        {value}
      </p>
    </div>
  );
}
