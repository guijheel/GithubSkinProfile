"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  FileWarning,
  GitPullRequest,
  Loader2,
  ScanLine,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { HealthFinding, HealthReport, Severity } from "@/lib/health/scan";
import type { FixProposal } from "@/lib/health/fixes";
import {
  applyHealthFixes,
  exportHealthReport,
  listAuditableRepositories,
  scanRepositoryHealth,
  type RepoAuditSummary,
  type RepoOption,
} from "@/server/actions/health";

const SEVERITY_META: Record<Severity, { label: string; className: string }> = {
  critical: { label: "Critical", className: "border-[#F87171]/40 bg-[#F87171]/10 text-[#FCA5A5]" },
  high: { label: "High", className: "border-[#FB923C]/40 bg-[#FB923C]/10 text-[#FDBA74]" },
  medium: { label: "Medium", className: "border-[#FBBF24]/40 bg-[#FBBF24]/10 text-[#FCD34D]" },
  low: { label: "Low", className: "border-[#60A5FA]/40 bg-[#60A5FA]/10 text-[#93C5FD]" },
  info: { label: "Info", className: "border-white/15 bg-white/5 text-muted" },
};

const CATEGORY_FILTERS = [
  { id: "all", label: "All" },
  { id: "security", label: "Security" },
  { id: "dependencies", label: "Dependencies" },
  { id: "quality", label: "Quality" },
  { id: "performance", label: "Performance" },
  { id: "accessibility", label: "Accessibility" },
  { id: "seo", label: "SEO" },
  { id: "health", label: "Health" },
] as const;

function scoreTone(score: number | null) {
  if (score === null) return "text-muted";
  if (score >= 85) return "text-[#6EE7B7]";
  if (score >= 65) return "text-[#FCD34D]";
  return "text-[#FCA5A5]";
}

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function ProjectHealthDashboard({ connected }: { connected: boolean }) {
  const [repos, setRepos] = useState<RepoOption[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(connected);
  const [repoKey, setRepoKey] = useState("");
  const [mode, setMode] = useState<"quick" | "full">("quick");
  const [scanning, setScanning] = useState(false);
  const [report, setReport] = useState<HealthReport | null>(null);
  const [proposals, setProposals] = useState<FixProposal[]>([]);
  const [history, setHistory] = useState<RepoAuditSummary[]>([]);
  const [auditId, setAuditId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [active, setActive] = useState<HealthFinding | null>(null);
  const [selectedFixes, setSelectedFixes] = useState<string[]>([]);
  const [applying, setApplying] = useState(false);
  const [applyResult, setApplyResult] = useState<{
    branch: string;
    pullRequestUrl: string | null;
    applied: Array<{ path: string; status: string; reason?: string }>;
  } | null>(null);
  const [showChecks, setShowChecks] = useState(false);
  const [previewFix, setPreviewFix] = useState<string | null>(null);

  useEffect(() => {
    if (!connected) return;
    let cancelled = false;
    listAuditableRepositories().then((result) => {
      if (cancelled) return;
      setLoadingRepos(false);
      if (result.ok && result.data) {
        setRepos(result.data);
        setRepoKey(result.data[0] ? `${result.data[0].owner}/${result.data[0].name}` : "");
      } else {
        setError(result.ok ? "No repository was returned." : result.error);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [connected]);

  const scan = useCallback(async () => {
    const selected = repos.find((repo) => `${repo.owner}/${repo.name}` === repoKey);
    if (!selected) return;
    setScanning(true);
    setError(null);
    setApplyResult(null);
    setSelectedFixes([]);
    setActive(null);
    setReport(null);
    setSeverityFilter("all");
    setCategoryFilter("all");
    const result = await scanRepositoryHealth({ owner: selected.owner, repo: selected.name, mode });
    setScanning(false);
    if (!result.ok || !result.data) {
      setError(result.ok ? "The scan returned no report." : result.error);
      return;
    }
    setReport(result.data.report);
    setProposals(result.data.proposals);
    setHistory(result.data.history);
    setAuditId(result.data.auditId);
    setSelectedFixes(result.data.proposals.map((proposal) => proposal.id));
  }, [mode, repoKey, repos]);

  const findings = useMemo(() => {
    if (!report) return [];
    return report.findings.filter(
      (finding) =>
        (severityFilter === "all" || finding.severity === severityFilter) &&
        (categoryFilter === "all" || finding.category === categoryFilter),
    );
  }, [report, severityFilter, categoryFilter]);

  const counts = useMemo(() => {
    const base: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    for (const finding of report?.findings ?? []) base[finding.severity] = (base[finding.severity] ?? 0) + 1;
    return base;
  }, [report]);

  const previous = history[1];
  const delta =
    report?.overall != null && previous?.overall != null ? report.overall - previous.overall : null;

  async function applyFixes() {
    if (!report || selectedFixes.length === 0) return;
    setApplying(true);
    const result = await applyHealthFixes({
      owner: report.repository.owner,
      repo: report.repository.name,
      fixIds: selectedFixes,
    });
    setApplying(false);
    if (!result.ok || !result.data) {
      toast.error(result.ok ? "No fix result was returned." : result.error);
      return;
    }
    setApplyResult(result.data);
    toast.success(
      result.data.pullRequestUrl
        ? "Fix branch pushed and pull request opened."
        : "Fix branch pushed. Review it before opening a pull request.",
    );
  }

  async function exportMarkdown() {
    if (!auditId) return;
    const result = await exportHealthReport(auditId);
    if (!result.ok || !result.data) {
      toast.error(result.ok ? "No report was returned." : result.error);
      return;
    }
    download(result.data.filename, result.data.markdown, "text/markdown");
  }

  if (!connected) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 text-sm text-muted">
        Connect your GitHub account to scan a repository.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Scan controls */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[240px] flex-1 space-y-1.5 text-xs text-muted">
            Repository
            <select
              className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-foreground"
              value={repoKey}
              onChange={(event) => setRepoKey(event.target.value)}
              disabled={loadingRepos || scanning}
            >
              {loadingRepos ? <option>Loading repositories…</option> : null}
              {!loadingRepos && repos.length === 0 ? <option value="">No repository available</option> : null}
              {repos.map((repo) => (
                <option key={repo.fullName} value={`${repo.owner}/${repo.name}`}>
                  {repo.fullName}
                  {repo.private ? " (private)" : ""}
                  {repo.archived ? " (archived)" : ""}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5 text-xs text-muted">
            Mode
            <div className="flex rounded-lg border border-white/10 bg-black/30 p-1">
              {(["quick", "full"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setMode(value)}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs capitalize transition",
                    mode === value ? "bg-white/10 text-foreground" : "text-muted hover:text-foreground",
                  )}
                >
                  {value === "quick" ? "Quick scan" : "Full audit"}
                </button>
              ))}
            </div>
          </div>

          <Button onClick={scan} disabled={!repoKey || scanning} className="gap-2">
            {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanLine className="h-4 w-4" />}
            {scanning ? "Scanning…" : "Scan repository"}
          </Button>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-muted">
          Static analysis only: the repository tree and selected files are read through the GitHub API, npm
          advisories are queried on OSV.dev. No code from the repository is executed.
          {mode === "quick" ? " Quick scan limits depth to ~90 files." : " Full audit reads up to ~320 files."}
        </p>
      </section>

      {error ? (
        <div className="flex items-start gap-2 rounded-xl border border-[#F87171]/30 bg-[#F87171]/5 p-4 text-sm text-[#FCA5A5]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      {scanning ? (
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-6 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin text-[#A78BFA]" />
          Reading the tree, fetching files, running rules and querying OSV.dev…
        </div>
      ) : null}

      {report ? (
        <>
          {/* Overview */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Project health</p>
                <div className="mt-1 flex items-end gap-2">
                  <span className={cn("text-4xl font-semibold tabular-nums", scoreTone(report.overall))}>
                    {report.overall === null ? "—" : report.overall}
                  </span>
                  <span className="pb-1 text-sm text-muted">/ 100</span>
                  {delta !== null ? (
                    <span
                      className={cn(
                        "pb-1 text-xs",
                        delta > 0 ? "text-[#6EE7B7]" : delta < 0 ? "text-[#FCA5A5]" : "text-muted",
                      )}
                    >
                      {delta > 0 ? "+" : ""}
                      {delta} vs previous
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-muted">
                  {report.repository.owner}/{report.repository.name} · commit{" "}
                  <span className="font-mono">{report.repository.commitSha.slice(0, 7)}</span> ·{" "}
                  {report.filesScanned} files · {Math.round(report.bytesScanned / 1024)} KB ·{" "}
                  {report.durationMs} ms
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] uppercase tracking-wide text-muted">
                  Coverage {report.coverage}%
                </span>
                <a
                  href={`${report.repository.url}/commit/${report.repository.commitSha}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] text-muted hover:text-foreground"
                >
                  View commit
                </a>
                <Button size="sm" variant="outline" className="gap-2" onClick={exportMarkdown}>
                  <Download className="h-3.5 w-3.5" /> Markdown
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    download(
                      `${report.repository.owner}-${report.repository.name}.json`,
                      JSON.stringify(report, null, 2),
                      "application/json",
                    )
                  }
                >
                  JSON
                </Button>
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {report.categories.map((category) => (
                <div key={category.category} className="rounded-xl border border-white/10 bg-black/20 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-muted">{category.label}</p>
                    <span className="text-[10px] text-muted">{category.coverage}%</span>
                  </div>
                  <p className={cn("mt-1 text-xl font-semibold tabular-nums", scoreTone(category.score))}>
                    {category.score === null ? "not scored" : category.score}
                  </p>
                  <p className="text-[10px] text-muted">
                    {category.findings} finding{category.findings === 1 ? "" : "s"}
                    {category.checksSkipped > 0 ? ` · ${category.checksSkipped} check(s) skipped` : ""}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-muted">
              {(["critical", "high", "medium", "low"] as const).map((severity) => (
                <span key={severity} className="inline-flex items-center gap-1">
                  <span className={cn("rounded border px-1.5 py-0.5 text-[10px]", SEVERITY_META[severity].className)}>
                    {SEVERITY_META[severity].label}
                  </span>
                  {counts[severity] ?? 0}
                </span>
              ))}
              <span>OSV: {report.dependencies.osvStatus}</span>
              {report.truncated ? <span className="text-[#FCD34D]">File coverage truncated</span> : null}
            </div>
          </section>

          {/* Findings */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.02]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-4">
              <div>
                <h2 className="text-sm font-medium">Findings</h2>
                <p className="text-[11px] text-muted">
                  {findings.length} of {report.findings.length} shown · sorted by severity
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  className="rounded-lg border border-white/10 bg-black/30 px-2 py-1.5 text-xs"
                  value={severityFilter}
                  onChange={(event) => setSeverityFilter(event.target.value as Severity | "all")}
                >
                  <option value="all">All severities</option>
                  {(["critical", "high", "medium", "low", "info"] as const).map((severity) => (
                    <option key={severity} value={severity}>
                      {SEVERITY_META[severity].label} ({counts[severity] ?? 0})
                    </option>
                  ))}
                </select>
                <select
                  className="rounded-lg border border-white/10 bg-black/30 px-2 py-1.5 text-xs"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                >
                  {CATEGORY_FILTERS.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {findings.length === 0 ? (
              <p className="p-6 text-sm text-muted">
                No finding matches these filters. This does not prove the code is safe: only the executed checks
                ran.
              </p>
            ) : (
              <ul className="divide-y divide-white/5">
                {findings.map((finding) => (
                  <li key={finding.id}>
                    <button
                      type="button"
                      onClick={() => setActive(finding)}
                      className={cn(
                        "flex w-full items-start gap-3 p-3 text-left transition hover:bg-white/[0.03]",
                        active?.id === finding.id && "bg-white/[0.04]",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 rounded border px-1.5 py-0.5 text-[10px] uppercase tracking-wide",
                          SEVERITY_META[finding.severity].className,
                        )}
                      >
                        {SEVERITY_META[finding.severity].label}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{finding.title}</span>
                        <span className="mt-0.5 block truncate font-mono text-[11px] text-muted">
                          {finding.file ?? "repository"}
                          {finding.line ? `:${finding.line}` : ""} · {finding.category} · {finding.ruleId}
                        </span>
                      </span>
                      <span className="shrink-0 text-[10px] text-muted">
                        {finding.confidence} confidence
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {active ? (
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded border px-1.5 py-0.5 text-[10px] uppercase",
                        SEVERITY_META[active.severity].className,
                      )}
                    >
                      {SEVERITY_META[active.severity].label}
                    </span>
                    <span className="text-[11px] text-muted">{active.ruleId}</span>
                  </div>
                  <h3 className="mt-2 text-base font-medium">{active.title}</h3>
                  <p className="mt-1 font-mono text-[11px] text-muted">
                    {active.file ?? "repository"}
                    {active.line ? `:${active.line}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="text-xs text-muted hover:text-foreground"
                >
                  Close
                </button>
              </div>

              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <div className="space-y-2 text-sm">
                  <p className="text-muted">{active.description}</p>
                  <p>
                    <span className="text-[11px] uppercase tracking-wide text-muted">Impact</span>
                    <br />
                    {active.impact}
                  </p>
                  <p>
                    <span className="text-[11px] uppercase tracking-wide text-muted">Recommended fix</span>
                    <br />
                    {active.recommendation}
                  </p>
                  <p className="text-[11px] text-muted">
                    Effort: {active.effort} · Confidence: {active.confidence} · Fix engine:{" "}
                    {active.fixable ? "supported" : "manual change required"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted">Code</p>
                  <pre className="mt-1 overflow-x-auto rounded-xl border border-white/10 bg-black/40 p-3 text-[11px] leading-relaxed">
                    <code>
                      {active.snippet ? (
                        <>
                          {active.line ? <span className="mr-3 select-none text-white/25">{active.line}</span> : null}
                          <span className="text-[#FCD34D]">{active.snippet}</span>
                        </>
                      ) : (
                        <span className="text-muted">No code excerpt for this repository-level check.</span>
                      )}
                    </code>
                  </pre>
                  <p className="mt-2 text-[10px] text-muted">
                    Secrets are masked. Automated fixes are limited to additive repository files; source code is
                    never rewritten automatically.
                  </p>
                </div>
              </div>
            </section>
          ) : null}

          {/* Fix engine */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-medium">
                  <Sparkles className="h-4 w-4 text-[#A78BFA]" /> Auto-fix engine
                </h2>
                <p className="text-[11px] text-muted">
                  Additive files only, committed on a new branch and proposed as a pull request. Never on the
                  default branch.
                </p>
              </div>
              <Button onClick={applyFixes} disabled={applying || selectedFixes.length === 0} className="gap-2">
                {applying ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitPullRequest className="h-4 w-4" />}
                Apply {selectedFixes.length} fix{selectedFixes.length === 1 ? "" : "es"}
              </Button>
            </div>

            {proposals.length === 0 ? (
              <p className="mt-3 text-sm text-muted">
                No automatic fix is available for the current findings. Repository hygiene files already exist.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {proposals.map((proposal) => {
                  const checked = selectedFixes.includes(proposal.id);
                  return (
                    <li
                      key={proposal.id}
                      className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/20 p-3"
                    >
                      <button
                        type="button"
                        aria-pressed={checked}
                        onClick={() =>
                          setSelectedFixes((current) =>
                            current.includes(proposal.id)
                              ? current.filter((id) => id !== proposal.id)
                              : [...current, proposal.id],
                          )
                        }
                        className={cn(
                          "mt-0.5 flex h-5 w-5 items-center justify-center rounded border",
                          checked
                            ? "border-[#A78BFA] bg-[#A78BFA]/20 text-[#C4B5FD]"
                            : "border-white/20 text-transparent",
                        )}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm">{proposal.title}</p>
                        <p className="text-[11px] text-muted">{proposal.description}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] text-muted">
                          <span>
                            {proposal.path} · {proposal.mode === "append" ? "append" : "create"}
                          </span>
                          <button
                            type="button"
                            onClick={() => setPreviewFix(previewFix === proposal.id ? null : proposal.id)}
                            className="font-sans text-[10px] text-[#C4B5FD] hover:underline"
                          >
                            {previewFix === proposal.id ? "Hide file" : "View file"}
                          </button>
                        </p>
                        {previewFix === proposal.id ? (
                          <pre className="mt-2 max-h-56 overflow-auto rounded-lg border border-white/10 bg-black/40 p-2 text-[10px] leading-relaxed text-[#D4D4D8]">
                            <code>{proposal.content}</code>
                          </pre>
                        ) : null}
                      </div>
                      <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                    </li>
                  );
                })}
              </ul>
            )}

            {applyResult ? (
              <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3 text-sm">
                <p className="font-mono text-[11px] text-muted">branch {applyResult.branch}</p>
                <ul className="mt-2 space-y-1 text-[12px]">
                  {applyResult.applied.map((entry) => (
                    <li key={`${entry.path}-${entry.status}`} className="flex items-start gap-2">
                      <span className={entry.status === "committed" ? "text-[#6EE7B7]" : "text-[#FCD34D]"}>
                        {entry.status}
                      </span>
                      <span className="font-mono">{entry.path}</span>
                      {entry.reason ? <span className="text-muted">— {entry.reason}</span> : null}
                    </li>
                  ))}
                </ul>
                {applyResult.pullRequestUrl ? (
                  <a
                    href={applyResult.pullRequestUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs text-[#C4B5FD] hover:underline"
                  >
                    Open pull request <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <p className="mt-2 text-[11px] text-[#FCD34D]">
                    The branch was pushed but no pull request was opened. Open it manually from GitHub.
                  </p>
                )}
              </div>
            ) : null}
          </section>

          {/* Limits & checks */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
            <button
              type="button"
              onClick={() => setShowChecks((value) => !value)}
              className="flex w-full items-center justify-between text-left"
            >
              <span className="flex items-center gap-2 text-sm font-medium">
                <ShieldAlert className="h-4 w-4 text-[#FCD34D]" /> Coverage, skipped checks and limits
              </span>
              <ChevronDown className={cn("h-4 w-4 transition", showChecks && "rotate-180")} />
            </button>
            <div className="mt-2 grid gap-1 text-[11px] text-muted sm:grid-cols-3">
              <span>{report.checks.filter((check) => check.status === "run").length} checks executed</span>
              <span>{report.checks.filter((check) => check.status === "skipped").length} checks skipped</span>
              <span>{report.coverage}% coverage</span>
            </div>

            {showChecks ? (
              <div className="mt-3 space-y-3">
                <ul className="space-y-1.5">
                  {report.checks
                    .filter((check) => check.status === "skipped")
                    .map((check) => (
                      <li key={check.id} className="rounded-lg border border-white/10 bg-black/20 p-2 text-[11px]">
                        <span className="text-[#FCD34D]">Skipped</span> · {check.label}
                        <br />
                        <span className="text-muted">{check.reason}</span>
                      </li>
                    ))}
                </ul>
                <ul className="list-disc space-y-1 pl-4 text-[11px] text-muted">
                  {report.limits.map((limit) => (
                    <li key={limit}>{limit}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          {/* History */}
          {history.length > 1 ? (
            <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <h2 className="text-sm font-medium">Audit history</h2>
              <ul className="mt-2 space-y-1 text-[12px]">
                {history.slice(0, 6).map((entry) => (
                  <li key={entry.id} className="flex flex-wrap items-center gap-2 text-muted">
                    <span className="font-mono text-foreground">{entry.commitSha.slice(0, 7)}</span>
                    <span>{new Date(entry.createdAt).toLocaleString()}</span>
                    <span>{entry.mode}</span>
                    <span>{entry.overall === null ? "not scored" : `${entry.overall}/100`}</span>
                    <span>{entry.findings} findings</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      ) : null}

      {!report && !scanning && !error ? (
        <div className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-muted">
          Select a repository and run a scan. Scores only appear for categories whose checks actually executed.
        </div>
      ) : null}
    </div>
  );
}
