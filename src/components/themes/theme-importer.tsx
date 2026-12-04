"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileJson,
  FileArchive,
  Link2,
  Loader2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { ThemePreview } from "@/components/themes/theme-preview";
import { Github } from "@/components/icons/github-icon";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/editor/fields";
import { parseThemeDocument, categoryLabel, type ThemeDocument } from "@/lib/themes/schema";
import { importTheme, previewRemoteTheme } from "@/server/actions/themes";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_THEME_BYTES = 200_000;

type Mode = "file" | "url" | "github";

export function ThemeImporter() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<Mode>("file");
  const [preview, setPreview] = useState<{ document: ThemeDocument; source: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [url, setUrl] = useState("");
  const [repository, setRepository] = useState("");
  const [path, setPath] = useState("theme.json");
  const [branch, setBranch] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);

  function validate(text: string, source: string) {
    if (text.length > MAX_THEME_BYTES) {
      setError("The theme is larger than the 200 KB limit.");
      return;
    }
    if (/<script|javascript:/i.test(text)) {
      setError("Script content is not allowed in a theme file.");
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      setError("This file is not valid JSON.");
      return;
    }
    const result = parseThemeDocument(parsed);
    if (!result.ok) {
      setError(result.issues?.length ? `${result.error} ${result.issues[0]}` : result.error);
      return;
    }
    setError(null);
    setPreview({ document: result.theme, source });
  }

  async function handleFile(file: File) {
    setError(null);
    setPreview(null);
    setFileName(file.name);
    if (file.size > MAX_FILE_BYTES) {
      setError("Archives are limited to 5 MB.");
      return;
    }

    const isZip = file.name.toLowerCase().endsWith(".zip") || file.type.includes("zip");
    try {
      if (isZip) {
        const { default: JSZip } = await import("jszip");
        const archive = await JSZip.loadAsync(file);
        const candidates = Object.values(archive.files)
          .filter((entry) => !entry.dir && /(^|\/)theme\.json$/i.test(entry.name))
          .sort((a, b) => a.name.split("/").length - b.name.split("/").length);
        const themeFile = candidates[0];
        if (!themeFile) {
          setError("No theme.json found in this archive. ZIP imports expect theme.json at the root.");
          return;
        }
        const text = await themeFile.async("string");
        validate(text, `zip:${file.name}/${themeFile.name}`);
      } else {
        const text = await file.text();
        validate(text, `file:${file.name}`);
      }
    } catch {
      setError("This archive could not be read.");
    }
  }

  async function fetchRemote() {
    setLoading(true);
    setError(null);
    setPreview(null);
    const response =
      mode === "url"
        ? await previewRemoteTheme({ kind: "url", url })
        : await previewRemoteTheme({
            kind: "github",
            repository,
            path: path || "theme.json",
            branch: branch || undefined,
          });
    setLoading(false);
    if (!response.ok || !response.data) {
      setError(response.ok ? "No theme returned." : response.error);
      return;
    }
    setPreview(response.data);
  }

  async function confirmImport() {
    if (!preview) return;
    setImporting(true);
    const response = await importTheme({ document: preview.document, source: preview.source });
    setImporting(false);
    if (!response.ok || !response.data) {
      toast.error(response.ok ? "Import failed." : response.error);
      return;
    }
    toast.success("Theme imported into your library");
    router.push(`/dashboard/themes/${response.data.id}`);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Link href="/dashboard/themes" className="flex items-center gap-1.5 hover:text-foreground">
          <ArrowLeft className="size-3.5" /> Theme Library
        </Link>
        <span className="text-[#3F3F46]">/</span>
        <span className="text-foreground">Import theme</span>
      </div>

      <div>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-accent">Theme Studio</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Import a theme</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted">
          JSON, ZIP archives, public URLs and GitHub repositories. Everything is validated against
          schema 1.x, and imported files are never executed.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="flex gap-1 rounded-lg border border-border bg-surface p-1">
            {(
              [
                ["file", "File", FileJson],
                ["url", "URL", Link2],
                ["github", "GitHub", Github],
              ] as [Mode, string, typeof FileJson][]
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setMode(id);
                  setError(null);
                  setPreview(null);
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
                  mode === id ? "bg-[#242429] text-foreground" : "text-muted"
                }`}
                aria-pressed={mode === id}
              >
                <Icon className="size-3.5" /> {label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-border bg-card p-5">
            {mode === "file" ? (
              <div className="space-y-4">
                <div
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    const file = event.dataTransfer.files[0];
                    if (file) void handleFile(file);
                  }}
                  className="rounded-xl border border-dashed border-border px-6 py-12 text-center"
                >
                  <Upload className="mx-auto size-6 text-accent" />
                  <p className="mt-3 text-sm font-medium">Drop a theme file here</p>
                  <p className="mt-1 text-xs text-muted">theme.json or a .zip archive (max 5 MB)</p>
                  <input
                    ref={fileInput}
                    type="file"
                    accept=".json,.zip,application/json,application/zip"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void handleFile(file);
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    className="mt-4"
                    onClick={() => fileInput.current?.click()}
                  >
                    <FileArchive /> Choose file
                  </Button>
                  {fileName ? (
                    <p className="mt-3 truncate text-[11px] text-muted">{fileName}</p>
                  ) : null}
                </div>
                <p className="text-[11px] leading-relaxed text-[#7A7A85]">
                  ZIP archives are read in your browser; only <code>theme.json</code> is used. No
                  script, component or executable content from an archive is ever run.
                </p>
              </div>
            ) : mode === "url" ? (
              <div className="space-y-4">
                <Field label="Public theme URL" htmlFor="themeUrl" hint="HTTPS only. Private network addresses are blocked.">
                  <Input
                    id="themeUrl"
                    value={url}
                    onChange={(event) => setUrl(event.target.value)}
                    placeholder="https://raw.githubusercontent.com/owner/repo/main/theme.json"
                  />
                </Field>
                <Button type="button" onClick={fetchRemote} disabled={loading || !url}>
                  {loading ? <Loader2 className="animate-spin" /> : <Link2 />} Fetch theme
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <Field label="Repository" htmlFor="repo" hint="Public repository, owner/name format.">
                  <Input
                    id="repo"
                    value={repository}
                    onChange={(event) => setRepository(event.target.value)}
                    placeholder="octocat/my-theme"
                  />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="File path" htmlFor="repoPath">
                    <Input
                      id="repoPath"
                      value={path}
                      onChange={(event) => setPath(event.target.value)}
                      placeholder="theme.json"
                    />
                  </Field>
                  <Field label="Branch (optional)" htmlFor="repoBranch">
                    <Input
                      id="repoBranch"
                      value={branch}
                      onChange={(event) => setBranch(event.target.value)}
                      placeholder="main"
                    />
                  </Field>
                </div>
                <Button
                  type="button"
                  onClick={fetchRemote}
                  disabled={loading || !repository.includes("/")}
                >
                  {loading ? <Loader2 className="animate-spin" /> : <Github />} Fetch from GitHub
                </Button>
              </div>
            )}

            {error ? (
              <div
                role="alert"
                className="mt-4 flex gap-2 rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs leading-relaxed text-[#FCA5A5]"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                {error}
              </div>
            ) : null}
          </div>

          <div className="rounded-xl border border-border bg-card/60 p-4 text-xs leading-relaxed text-muted">
            <p className="flex items-center gap-1.5 font-medium text-foreground">
              <ShieldCheck className="size-3.5 text-success" /> Import validation
            </p>
            <ul className="mt-2 space-y-1.5">
              {[
                "JSON schema 1.x validation with defaults for optional tokens",
                "200 KB configuration limit, 5 MB archive limit",
                "Scripts, javascript: URLs and embedded HTML are rejected",
                "Remote imports allow https only and block private IP ranges",
                "Nothing is saved until you confirm the preview",
              ].map((line) => (
                <li key={line} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" />
                  {line}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px]">
              Need a reference file?{" "}
              <a
                href="/api/themes/builtin:midnight-purple/export?format=json"
                className="text-accent hover:underline"
              >
                Download the Midnight Purple theme.json
              </a>
              .
            </p>
          </div>
        </div>

        <div className="min-w-0">
          {preview ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold">Preview</h2>
                <Badge variant="success">Valid theme</Badge>
                <Badge>{categoryLabel(preview.document.category)}</Badge>
                <Badge>v{preview.document.version}</Badge>
              </div>
              <div className="max-h-[70vh] overflow-y-auto rounded-2xl border border-border bg-[#0B0B0E] p-2">
                <ThemePreview theme={preview.document} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="min-w-0 truncate text-[11px] text-muted">Source: {preview.source}</p>
                <Button type="button" onClick={confirmImport} disabled={importing}>
                  {importing ? <Loader2 className="animate-spin" /> : <Upload />} Add to my themes
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/30 px-6 text-center">
              <FileJson className="size-7 text-accent" />
              <p className="mt-3 text-sm font-medium">Preview appears here</p>
              <p className="mt-1 max-w-xs text-xs text-muted">
                Choose a file, fetch a URL or connect a GitHub repository. You will see the exact
                theme before anything is added.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
