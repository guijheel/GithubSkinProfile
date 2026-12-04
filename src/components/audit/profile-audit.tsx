"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Markdown } from "@/components/markdown";
import { Github } from "@/components/icons/github-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { diffStats } from "@/lib/diff";
import type { AuditReport, ProfileFix, Severity } from "@/lib/audit/analyze";
import { README_STYLES } from "@/lib/audit/readme";
import {
  applyAuditChanges,
  generateAuditReadme,
  restoreProfileSnapshot,
  runProfileAudit,
} from "@/server/actions/audit";
import { cn } from "@/lib/utils";

export type SnapshotSummary = {
  id: string;
  kind: string;
  createdAt: string;
  restoredAt: string | null;
};

const SEVERITY_META: Record<Severity, { label: string; className: string }> = {
  critical: { label: "Critical", className: "border-[#F87171]/40 bg-[#F87171]/10 text-[#FCA5A5]" },
  improvement: { label: "Improvement", className: "border-[#FBBF24]/40 bg-[#FBBF24]/10 text-[#FCD34D]" },
  good: { label: "Good", className: "border-[#34D399]/40 bg-[#34D399]/10 text-[#6EE7B7]" },
};

export function ProfileAuditDashboard({
  username,
  connected,
  scopes,
  initialSnapshots,
}: {
  username: string;
  connected: boolean;
  scopes: string | null;
  initialSnapshots: SnapshotSummary[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [positioning, setPositioning] = useState("");
  const [report, setReport] = useState<AuditReport | null>(null);
  const [auditId, setAuditId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bioChoice, setBioChoice] = useState("");
  const [styleId, setStyleId] = useState(README_STYLES[0]!.id);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [preview, setPreview] = useState<{ markdown: string; styleLabel: string } | null>(null);
  const [applyReadme, setApplyReadme] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const [result, setResult] = useState<{ notes: string[]; readmeUrl: string | null } | null>(null);
  const [snapshots, setSnapshots] = useState<SnapshotSummary[]>(initialSnapshots);

  const canEditProfile = Boolean(scopes?.split(/\s+/).includes("user"));
  const currentBio = report?.profile.bio ?? "";

  useEffect(() => {
    setSnapshots(initialSnapshots);
  }, [initialSnapshots]);

  const groupedFindings = useMemo(() => {
    if (!report) return [];
    return (["critical", "improvement", "good"] as const)
      .map((severity) => ({
        severity,
        items: report.findings.filter((finding) => finding.severity === severity),
      }))
      .filter((group) => group.items.length > 0);
  }, [report]);

  function run() {
    setError(null);
    setResult(null);
    startTransition(async () => {
      const response = await runProfileAudit(positioning.trim() || undefined);
      if (!response.ok || !response.data) {
        setError(response.ok ? "The audit failed." : response.error);
        return;
      }
      const nextReport = response.data.report;
      setReport(nextReport);
      setAuditId(response.data.auditId);
      setBioChoice(
        nextReport.fixes.find((fix) => fix.field === "bio" && fix.appliesVia === "api")?.after ?? "",
      );
      setSelectedProjects(nextReport.projects.slice(0, 4).map((project) => project.name));
      setApplyReadme(false);
      setPreview(null);
      toast.success(`Audit complete — score ${nextReport.score}/100`);
    });
  }

  function generate() {
    if (!auditId) return;
    startTransition(async () => {
      const response = await generateAuditReadme({
        auditId,
        styleId,
        projects: selectedProjects,
      });
      if (!response.ok || !response.data) {
        toast.error(response.ok ? "Generation failed." : response.error);
        return;
      }
      setPreview({ markdown: response.data.markdown, styleLabel: response.data.styleLabel });
      setApplyReadme(true);
    });
  }

  function apply() {
    if (!auditId) return;
    setApplying(true);
    startTransition(async () => {
      const response = await applyAuditChanges({
        auditId,
        bio: bioChoice || undefined,
        applyReadme,
        styleId,
        projects: selectedProjects,
      });
      setApplying(false);
      setConfirmOpen(false);
      if (!response.ok) {
        toast.error(response.error);
        setError(response.error);
        return;
      }
      setResult({ notes: response.data?.notes ?? [], readmeUrl: response.data?.readmeUrl ?? null });
      toast.success("Changes applied to GitHub");
      router.refresh();
    });
  }

  function restore(snapshotId: string) {
    startTransition(async () => {
      const response = await restoreProfileSnapshot(snapshotId);
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Restored to the saved snapshot");
      setSnapshots((current) =>
        current.map((snapshot) =>
          snapshot.id === snapshotId ? { ...snapshot, restoredAt: new Date().toISOString() } : snapshot,
        ),
      );
      router.refresh();
    });
  }

  const selectedFix: ProfileFix | undefined = report?.fixes.find(
    (fix) => fix.field === "bio" && fix.after === bioChoice,
  );

  return (
    <div className="space-y-6">
      {/* Run panel */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="positioning" className="text-xs font-medium text-muted">
              Your positioning (optional, your own wording)
            </label>
            <Input
              id="positioning"
              value={positioning}
              onChange={(event) => setPositioning(event.target.value)}
              placeholder="Full Stack Developer | React & React Native | Node.js | UI/UX Designer"
              maxLength={160}
              className="mt-1.5"
            />
            <p className="mt-1.5 text-[11px] text-muted">
              Used only to propose a bio. It is never inferred from your repositories and never
              applied without confirmation.
            </p>
          </div>
          <Button onClick={run} disabled={pending || !connected}>
            {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {report ? "Re-run audit" : "Run profile audit"}
          </Button>
        </div>

        {!connected ? (
          <p className="mt-3 rounded-lg border border-[#FBBF24]/30 bg-[#FBBF24]/5 px-3 py-2 text-[11px] text-[#FCD34D]">
            Connect GitHub to audit <strong>@{username}</strong>.{" "}
            <Link href="/login" className="underline">
              Connect account
            </Link>
          </p>
        ) : null}

        {connected && !canEditProfile ? (
          <p className="mt-3 rounded-lg border border-[#FBBF24]/30 bg-[#FBBF24]/5 px-3 py-2 text-[11px] text-[#FCD34D]">
            Reading works with the current scopes, but updating your bio requires the{" "}
            <code>user</code> scope. Reconnect GitHub to enable the apply buttons.
          </p>
        ) : null}

        {error ? (
          <p className="mt-3 rounded-lg border border-[#F87171]/30 bg-[#F87171]/5 px-3 py-2 text-[11px] text-[#FCA5A5]">
            {error}
          </p>
        ) : null}
      </div>

      {!report ? (
        <div className="rounded-2xl border border-dashed border-border px-6 py-16 text-center">
          <ShieldCheck className="mx-auto size-8 text-accent" />
          <h2 className="mt-3 text-lg font-semibold">No audit yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            The audit reads your public profile, your repositories and your profile README. It never
            invents data: unavailable values are reported as unavailable.
          </p>
        </div>
      ) : (
        <>
          {/* Score */}
          <section className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5 lg:grid-cols-[200px_minmax(0,1fr)]">
            <div className="flex items-center gap-4">
              <div
                className="grid size-28 shrink-0 place-items-center rounded-full"
                style={{
                  background: `conic-gradient(#8B5CF6 ${report.score * 3.6}deg, #27272A 0deg)`,
                }}
              >
                <div className="grid size-[84px] place-items-center rounded-full bg-card text-center">
                  <div>
                    <p className="text-2xl font-semibold">{report.score}</p>
                    <p className="text-[10px] uppercase tracking-wider text-muted">/ 100</p>
                  </div>
                </div>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-accent">Profile audit</p>
                <h2 className="mt-1 text-lg font-semibold capitalize">@{report.login} · {report.grade}</h2>
                <p className="text-[11px] text-muted">
                  {report.findings.filter((finding) => finding.severity === "critical").length} critical ·{" "}
                  {report.findings.filter((finding) => finding.severity === "improvement").length} improvements
                </p>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {report.categories.map((category) => (
                <div key={category.id} className="rounded-lg border border-border px-3 py-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="truncate text-muted">{category.label}</span>
                    <span className="font-mono">{category.score}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${category.score}%`,
                        background:
                          category.score >= 80 ? "#34D399" : category.score >= 50 ? "#FBBF24" : "#F87171",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Before / after */}
          <section className="grid gap-3 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#F87171]/25 bg-[#F87171]/[0.04] p-4">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#FCA5A5]">Before</p>
              <p className="mt-2 text-sm font-medium">{report.profile.name ?? report.login}</p>
              <p className="mt-1 whitespace-pre-wrap text-[12px] text-muted">
                {report.profile.bio || "No bio"}
              </p>
              <p className="mt-2 text-[11px] text-muted">
                {report.profile.location || "No location"} · {report.profile.blog || "No website"}
              </p>
              <p className="mt-1 text-[11px] text-muted">
                README: {report.readme.exists ? `${report.readme.length} characters` : "missing"}
              </p>
            </div>
            <div className="rounded-2xl border border-[#34D399]/25 bg-[#34D399]/[0.04] p-4">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#6EE7B7]">After</p>
              <p className="mt-2 text-sm font-medium">{report.profile.name ?? report.login}</p>
              <p className="mt-1 whitespace-pre-wrap text-[12px] text-muted">
                {bioChoice || report.profile.bio || "No bio selected"}
              </p>
              <p className="mt-2 text-[11px] text-muted">
                {report.profile.location || "No location"} · {report.profile.blog || "No website"}
              </p>
              <p className="mt-1 text-[11px] text-muted">
                README: {applyReadme && preview ? `${preview.styleLabel} style` : "unchanged"}
              </p>
            </div>
          </section>

          {/* Findings */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Findings</h2>
            {groupedFindings.map((group) => (
              <div key={group.severity} className="space-y-2">
                {group.items.map((finding) => (
                  <div key={finding.id} className="rounded-xl border border-border bg-card p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                          SEVERITY_META[group.severity].className,
                        )}
                      >
                        {SEVERITY_META[group.severity].label}
                      </span>
                      <p className="text-sm font-medium">{finding.title}</p>
                      {finding.dataUnavailable ? (
                        <span className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted">
                          not available via API
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[12px] text-muted">{finding.detail}</p>
                    <p className="mt-1 text-[12px]">
                      <span className="text-accent">→ </span>
                      {finding.recommendation}
                    </p>
                    {finding.evidence ? (
                      <pre className="mt-2 overflow-x-auto rounded bg-white/[0.04] px-2 py-1 text-[10px] text-muted">
                        {finding.evidence}
                      </pre>
                    ) : null}
                    {finding.manualUrl ? (
                      <a
                        href={finding.manualUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-[11px] text-accent hover:underline"
                      >
                        <ExternalLink className="size-3" /> Open GitHub settings
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>
            ))}
          </section>

          {/* Fixes */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Corrections (review before applying)</h2>
            {report.fixes.length === 0 ? (
              <p className="rounded-xl border border-border bg-card p-3 text-[12px] text-muted">
                No safe automatic correction was found. Add a positioning above to draft a bio.
              </p>
            ) : (
              report.fixes.map((fix) => (
                <div
                  key={fix.id}
                  className={cn(
                    "rounded-xl border p-3",
                    bioChoice === fix.after ? "border-accent/50 bg-accent/[0.05]" : "border-border bg-card",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">{fix.label}</p>
                    <button
                      type="button"
                      onClick={() => setBioChoice(fix.after)}
                      className="rounded-md border border-border px-2 py-1 text-[11px] text-muted hover:text-foreground"
                    >
                      {bioChoice === fix.after ? "Selected" : "Select this bio"}
                    </button>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-lg border border-[#F87171]/25 bg-[#F87171]/5 p-2">
                      <p className="text-[10px] uppercase tracking-wider text-[#FCA5A5]">Before</p>
                      <p className="mt-1 whitespace-pre-wrap text-[12px]">{fix.before || "—"}</p>
                    </div>
                    <div className="rounded-lg border border-[#34D399]/25 bg-[#34D399]/5 p-2">
                      <p className="text-[10px] uppercase tracking-wider text-[#6EE7B7]">After</p>
                      <p className="mt-1 whitespace-pre-wrap text-[12px]">{fix.after}</p>
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] text-muted">{fix.reason}</p>
                </div>
              ))
            )}
          </section>

          {/* Projects */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Project showcase</h2>
              <p className="text-[11px] text-muted">{selectedProjects.length}/6 selected</p>
            </div>
            <div className="grid gap-2 lg:grid-cols-2">
              {report.projects.slice(0, 10).map((project) => {
                const selected = selectedProjects.includes(project.name);
                return (
                  <button
                    key={project.name}
                    type="button"
                    onClick={() =>
                      setSelectedProjects((current) =>
                        current.includes(project.name)
                          ? current.filter((name) => name !== project.name)
                          : [...current, project.name].slice(0, 6),
                      )
                    }
                    className={cn(
                      "rounded-xl border p-3 text-left transition",
                      selected ? "border-accent/50 bg-accent/[0.05]" : "border-border bg-card hover:border-[#3F3F46]",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium">{project.name}</p>
                      <span className="flex items-center gap-1 text-[10px] text-muted">
                        {selected ? <Check className="size-3 text-accent" /> : null}
                        {project.score}/100
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-muted">
                      {project.description || "No description on GitHub"}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {project.language ? (
                        <span className="rounded-full border border-border px-1.5 py-0.5 text-[10px]">
                          {project.language}
                        </span>
                      ) : null}
                      {project.topics.slice(0, 3).map((topic) => (
                        <span key={topic} className="rounded-full border border-border px-1.5 py-0.5 text-[10px]">
                          {topic}
                        </span>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[10px] text-muted">{project.reasons.slice(0, 3).join(" · ")}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Skills */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Detected technologies</h2>
            <p className="text-[11px] text-muted">
              Detection comes from languages, repository names, descriptions and topics. It is not a
              skill level: uncheck anything you would not defend in an interview.
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {report.skills.map((group) => (
                <div key={group.id} className="rounded-xl border border-border bg-card p-3">
                  <p className="text-xs font-medium">{group.label}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {group.skills.map((skill) => (
                      <span
                        key={skill.id}
                        title={`Detected in ${skill.repositories} repositories`}
                        className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted"
                      >
                        {skill.label}
                        <span className="ml-1 text-[9px] opacity-70">×{skill.repositories}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* README */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">README generation</h2>
            <div className="flex flex-wrap gap-1.5">
              {README_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setStyleId(style.id)}
                  aria-pressed={styleId === style.id}
                  title={style.description}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11px] transition",
                    styleId === style.id
                      ? "border-accent/60 bg-accent/15 text-foreground"
                      : "border-border text-muted hover:text-foreground",
                  )}
                >
                  {style.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" onClick={generate} disabled={pending}>
                {pending ? <Loader2 className="animate-spin" /> : <Sparkles />} Generate preview
              </Button>
              {preview ? (
                <label className="inline-flex items-center gap-2 text-[11px] text-muted">
                  <input
                    type="checkbox"
                    checked={applyReadme}
                    onChange={(event) => setApplyReadme(event.target.checked)}
                    className="size-3.5 accent-[#8B5CF6]"
                  />
                  Publish this README when applying
                </label>
              ) : null}
            </div>

            {preview ? (
              <div className="grid gap-3 lg:grid-cols-2">
                <div className="rounded-xl border border-border bg-[#0B0B0E] p-3">
                  <p className="mb-2 text-[10px] uppercase tracking-wider text-muted">
                    Rendered preview · {preview.styleLabel}
                  </p>
                  <div className="max-h-[560px] overflow-y-auto rounded-lg bg-white p-4 text-black">
                    <Markdown content={preview.markdown} />
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-card p-3">
                  <p className="mb-2 text-[10px] uppercase tracking-wider text-muted">Markdown source</p>
                  <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap break-words text-[10px] text-muted">
                    {preview.markdown}
                  </pre>
                </div>
              </div>
            ) : null}
          </section>

          {/* Apply */}
          <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
            <h2 className="text-sm font-semibold">Apply to GitHub</h2>
            <ul className="space-y-1 text-[11px] text-muted">
              <li>
                <strong className="text-foreground">Bio:</strong>{" "}
                {bioChoice ? `“${bioChoice}”` : "no change selected"}
              </li>
              <li>
                <strong className="text-foreground">README:</strong>{" "}
                {applyReadme && preview ? `${preview.styleLabel} style` : "no change selected"}
              </li>
              <li>
                Manual actions (avatar, status, pinned repositories, name) stay manual:{" "}
                <a href="https://github.com/settings/profile" target="_blank" rel="noreferrer" className="text-accent hover:underline">
                  open GitHub settings
                </a>
              </li>
            </ul>

            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => setConfirmOpen(true)}
                disabled={!auditId || (!bioChoice && !applyReadme) || applying}
              >
                {applying ? <Loader2 className="animate-spin" /> : <Github />} Review and apply
              </Button>
              {selectedFix ? (
                <span className="self-center text-[10px] text-muted">
                  {diffStats(currentBio, bioChoice).added} line(s) added ·{" "}
                  {diffStats(currentBio, bioChoice).removed} removed
                </span>
              ) : null}
            </div>

            {result ? (
              <div className="rounded-lg border border-[#34D399]/30 bg-[#34D399]/5 p-3 text-[11px] text-[#6EE7B7]">
                <p className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="size-3.5" /> Applied
                </p>
                <ul className="mt-1 list-inside list-disc space-y-0.5">
                  {result.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
                {result.readmeUrl ? (
                  <a
                    href={result.readmeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 underline"
                  >
                    <ExternalLink className="size-3" /> View the commit
                  </a>
                ) : null}
              </div>
            ) : null}
          </section>

          {/* Snapshots */}
          <section className="space-y-2">
            <h2 className="text-sm font-semibold">Backups & restore</h2>
            {snapshots.length === 0 ? (
              <p className="text-[11px] text-muted">
                Nothing has been written yet. Before the first change, the current bio and README
                are saved here automatically.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {snapshots.map((snapshot) => (
                  <li
                    key={snapshot.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-[11px]"
                  >
                    <span>
                      <span className="font-medium">{snapshot.kind}</span> ·{" "}
                      {new Date(snapshot.createdAt).toLocaleString()}
                      {snapshot.restoredAt ? " · restored" : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => restore(snapshot.id)}
                      disabled={Boolean(snapshot.restoredAt) || pending}
                      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-muted hover:text-foreground disabled:opacity-40"
                    >
                      <RotateCcw className="size-3" /> Restore
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Data availability */}
          <section className="rounded-xl border border-border bg-card p-3 text-[11px] text-muted">
            <p className="flex items-center gap-1.5 font-medium text-foreground">
              <AlertTriangle className="size-3.5 text-[#FBBF24]" /> Data the REST API does not expose
            </p>
            <p className="mt-1">
              GitHub status, pinned repositories, private contributions and the contribution calendar
              are not available through the REST endpoints used here. They are marked “not available
              via API” instead of being estimated. Pinned repositories can be chosen in Profile
              settings.
            </p>
          </section>
        </>
      )}

      {/* Confirmation dialog */}
      {confirmOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold">Confirm changes to @{report?.login}</h3>
                <p className="mt-1 text-[11px] text-muted">
                  The current values are saved first. You can restore them from the backups section.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label="Close"
                className="text-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2 text-[12px]">
              {bioChoice ? (
                <div className="rounded-lg border border-border p-2">
                  <p className="text-[10px] uppercase tracking-wider text-muted">Bio</p>
                  <p className="mt-1 text-[#FCA5A5] line-through">{currentBio || "—"}</p>
                  <p className="text-[#6EE7B7]">{bioChoice}</p>
                </div>
              ) : null}
              {applyReadme && preview ? (
                <div className="rounded-lg border border-border p-2">
                  <p className="text-[10px] uppercase tracking-wider text-muted">README</p>
                  <p>
                    {preview.styleLabel} · {preview.markdown.split("\n").length} lines will be
                    published {report?.readme.exists ? "(replacing the current README)" : "(no README today)"}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
                Cancel
              </Button>
              <Button onClick={apply} disabled={applying}>
                {applying ? <Loader2 className="animate-spin" /> : <Check />} Apply now
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
