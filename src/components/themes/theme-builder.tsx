"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Code2,
  Download,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Loader2,
  Palette,
  Redo2,
  RotateCcw,
  Save,
  Sparkles,
  SplitSquareHorizontal,
  Trash2,
  Type,
  Undo2,
  Upload,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { ThemePreview, ThemeCompare } from "@/components/themes/theme-preview";
import { ColorField, Field, PanelSection, ToggleRow } from "@/components/editor/fields";
import { Button } from "@/components/ui/button";
import { Github } from "@/components/icons/github-icon";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn, formatDate } from "@/lib/utils";
import {
  FONT_OPTIONS,
  THEME_CATEGORIES,
  parseThemeDocument,
  type ThemeDocument,
} from "@/lib/themes/schema";
import {
  ANIMATION_BACKGROUNDS,
  ANIMATION_EASINGS,
  ANIMATION_EFFECTS,
  ANIMATION_ENTRANCES,
  ANIMATION_INTERACTIONS,
  ANIMATION_PRESETS,
  ANIMATION_TIMELINE_TARGETS,
  ANIMATION_TRIGGERS,
  THEME_COMPOSITIONS,
} from "@/lib/themes/catalog";
import {
  applyTheme,
  createTheme,
  publishThemeToGithub,
  restoreThemeVersion,
  saveTheme,
} from "@/server/actions/themes";
import { themeExportUrl } from "@/lib/themes/urls";

type BuilderVersion = {
  id: string;
  version: string;
  message: string | null;
  createdAt: string;
};

type CompareOption = {
  source: string;
  name: string;
  theme: ThemeDocument;
};

const TABS = [
  { id: "colors", label: "Colors", icon: Palette },
  { id: "typography", label: "Type", icon: Type },
  { id: "components", label: "Style", icon: Layers },
  { id: "layout", label: "Layout", icon: LayoutGrid },
  { id: "motion", label: "Motion", icon: Sparkles },
  { id: "banner", label: "Banner", icon: ImageIcon },
  { id: "meta", label: "Meta", icon: Code2 },
  { id: "advanced", label: "JSON", icon: Code2 },
] as const;

type TabId = (typeof TABS)[number]["id"];

const DRAFT_PREFIX = "gss-theme-draft:";

export function ThemeBuilder({
  initialDocument,
  themeId,
  versions,
  compareOptions,
  activeSkinId,
  starterSource,
}: {
  initialDocument: ThemeDocument;
  themeId: string | null;
  versions: BuilderVersion[];
  compareOptions: CompareOption[];
  activeSkinId: string | null;
  starterSource?: string;
}) {
  const router = useRouter();
  const [theme, setTheme] = useState<ThemeDocument>(initialDocument);
  const [past, setPast] = useState<ThemeDocument[]>([]);
  const [future, setFuture] = useState<ThemeDocument[]>([]);
  const [tab, setTab] = useState<TabId>("colors");
  const [syncedJson, setSyncedJson] = useState(JSON.stringify(initialDocument));
  const [status, setStatus] = useState<"idle" | "saving" | "synced" | "error">("idle");
  const [savingVersion, setSavingVersion] = useState(false);
  const [mobileView, setMobileView] = useState<"editor" | "preview">("editor");
  const [compareSource, setCompareSource] = useState<string>("");
  const [jsonText, setJsonText] = useState(JSON.stringify(initialDocument, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [draftAvailable, setDraftAvailable] = useState<ThemeDocument | null>(null);
  const [githubOpen, setGithubOpen] = useState(false);
  const [repoName, setRepoName] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<{ repoUrl: string; commitUrl: string } | null>(null);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftKey = `${DRAFT_PREFIX}${themeId ?? "new"}`;

  const currentJson = JSON.stringify(theme);
  const dirty = currentJson !== syncedJson;

  function commit(updater: (previous: ThemeDocument) => ThemeDocument) {
    const next = updater(theme);
    setPast((history) => [...history, theme].slice(-60));
    setFuture([]);
    setTheme(next);
  }

  function patch<K extends keyof ThemeDocument>(key: K, value: ThemeDocument[K]) {
    commit((previous) => ({ ...previous, [key]: value }));
  }

  function patchColors(patch: Partial<ThemeDocument["colors"]>) {
    commit((previous) => ({ ...previous, colors: { ...previous.colors, ...patch } }));
  }

  function patchTypography(patch: Partial<ThemeDocument["typography"]>) {
    commit((previous) => ({ ...previous, typography: { ...previous.typography, ...patch } }));
  }

  function patchComponents(patch: Partial<ThemeDocument["components"]>) {
    commit((previous) => ({ ...previous, components: { ...previous.components, ...patch } }));
  }

  function patchBanner(patch: Partial<ThemeDocument["banner"]>) {
    commit((previous) => ({ ...previous, banner: { ...previous.banner, ...patch } }));
  }

  function patchWidgets(patch: Partial<ThemeDocument["widgets"]>) {
    commit((previous) => ({ ...previous, widgets: { ...previous.widgets, ...patch } }));
  }

  function patchLayout(patch: Partial<ThemeDocument["layout"]>) {
    commit((previous) => ({ ...previous, layout: { ...previous.layout, ...patch } }));
  }

  function patchAnimations(patch: Partial<ThemeDocument["animations"]>) {
    commit((previous) => ({ ...previous, animations: { ...previous.animations, ...patch } }));
  }

  function toggleListValue<T extends string>(list: T[], value: T, max: number): T[] {
    if (list.includes(value)) return list.filter((entry) => entry !== value);
    return [...list, value].slice(0, max);
  }

  function undo() {
    const previous = past[past.length - 1];
    if (!previous) return;
    setPast(past.slice(0, -1));
    setFuture([theme, ...future]);
    setTheme(previous);
  }

  function redo() {
    const next = future[0];
    if (!next) return;
    setPast([...past, theme].slice(-60));
    setFuture(future.slice(1));
    setTheme(next);
  }

  // Restore a local autosave draft if it differs from the stored theme.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { theme?: unknown; savedAt?: string };
      const result = parseThemeDocument(parsed.theme);
      if (result.ok && JSON.stringify(result.theme) !== JSON.stringify(initialDocument)) {
        setDraftAvailable(result.theme);
      }
    } catch {
      // Ignore malformed local drafts.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- draft recovery must run once on mount; re-running on initialDocument changes would resurrect a discarded draft.
  }, []);

  // Local draft backup on every change.
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        window.localStorage.setItem(
          draftKey,
          JSON.stringify({ theme, savedAt: new Date().toISOString() }),
        );
      } catch {
        // Storage can be full or disabled; autosave to the database still works.
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [theme, draftKey]);

  // Debounced server autosave for existing themes.
  useEffect(() => {
    if (!themeId) return;
    if (currentJson === syncedJson) return;
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);

    autosaveTimer.current = setTimeout(async () => {
      setStatus("saving");
      const response = await saveTheme({
        id: themeId,
        document: theme,
        createVersion: false,
      });
      if (!response.ok) {
        setStatus("error");
        return;
      }
      setSyncedJson(JSON.stringify(theme));
      setStatus("synced");
    }, 1400);

    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `theme` is tracked through currentJson; adding it would reset the 1400 ms debounce on every keystroke.
  }, [currentJson, syncedJson, themeId]);

  async function persist(createVersion: boolean) {
    const parsed = parseThemeDocument(theme);
    if (!parsed.ok) {
      toast.error(parsed.issues?.[0] ?? parsed.error);
      return;
    }

    if (!themeId) {
      const response = await createTheme({
        document: parsed.theme,
        source: starterSource ?? "builder",
      });
      if (!response.ok || !response.data) {
        toast.error(response.ok ? "Could not create the theme." : response.error);
        return;
      }
      toast.success("Theme created");
      window.localStorage.removeItem(draftKey);
      router.push(`/dashboard/themes/${response.data.id}`);
      return;
    }

    setSavingVersion(true);
    const response = await saveTheme({
      id: themeId,
      document: parsed.theme,
      createVersion,
    });
    setSavingVersion(false);
    if (!response.ok || !response.data) {
      toast.error(response.ok ? "Could not save the theme." : response.error);
      return;
    }

    const nextTheme = { ...parsed.theme, version: response.data.version };
    setTheme(nextTheme);
    setSyncedJson(JSON.stringify(nextTheme));
    setStatus("synced");
    if (createVersion) {
      toast.success(`Theme saved · v${response.data.version}`);
      router.refresh();
    }
  }

  async function applyNow() {
    if (!themeId) {
      toast.error("Save the theme before applying it.");
      return;
    }
    if (dirty) {
      toast.error("Wait for the autosave to finish or save a version first.");
      return;
    }
    const response = await applyTheme({ source: themeId, skinId: activeSkinId ?? undefined });
    if (!response.ok || !response.data) {
      toast.error(response.ok ? "No skin was created." : response.error);
      return;
    }
    toast.success(
      activeSkinId
        ? "Theme applied — your texts and widgets were preserved"
        : "Skin created from theme",
    );
    router.push(`/dashboard/editor/${response.data.skinId}`);
  }

  function applyJson() {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(jsonText);
    } catch {
      setJsonError("Invalid JSON. Check the syntax and try again.");
      return;
    }
    const result = parseThemeDocument(parsedJson);
    if (!result.ok) {
      setJsonError(result.issues?.[0] ?? result.error);
      return;
    }
    setJsonError(null);
    commit(() => result.theme);
    setTheme(result.theme);
    toast.success("JSON applied");
  }

  function restore(versionId: string) {
    if (!window.confirm("Restore this version? The current configuration will be replaced.")) return;
    void (async () => {
      const response = await restoreThemeVersion(versionId);
      if (!response.ok || !response.data) {
        toast.error(response.ok ? "Could not restore." : response.error);
        return;
      }
      setTheme(response.data.theme);
      setSyncedJson(JSON.stringify(response.data.theme));
      setPast([]);
      setFuture([]);
      toast.success("Version restored");
      router.refresh();
    })();
  }

  function downloadJson() {
    const blob = new Blob([JSON.stringify(theme, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${theme.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-theme.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function publishToGithub() {
    if (!themeId) return;
    setPublishing(true);
    const response = await publishThemeToGithub(themeId, repoName || undefined);
    setPublishing(false);
    if (!response.ok || !response.data) {
      toast.error(response.ok ? "Publishing failed." : response.error);
      return;
    }
    setPublishResult(response.data);
    toast.success("Theme published to GitHub");
  }

  // Undo/redo/save keyboard shortcuts.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isField =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void persist(true);
        return;
      }
      if (isField) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- undo/redo are recreated every render; theme and syncedJson already refresh the closure that needs them.
  }, [theme, syncedJson]);

  const compareTheme = compareOptions.find((option) => option.source === compareSource)?.theme;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <Link href="/dashboard/themes" className="flex items-center gap-1.5 hover:text-foreground">
            <ArrowLeft className="size-3.5" /> Theme Library
          </Link>
          <span className="text-[#3F3F46]">/</span>
          <span className="text-foreground">{theme.name || "Untitled theme"}</span>
          <Badge variant="accent">v{theme.version}</Badge>
          {themeId ? null : <Badge variant="warning">Draft</Badge>}
        </div>

        <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Input
              value={theme.name}
              onChange={(event) => patch("name", event.target.value)}
              maxLength={80}
              className="h-9 max-w-xs text-sm font-semibold"
              aria-label="Theme name"
            />
            <span
              className={cn(
                "flex items-center gap-1.5 text-[11px]",
                status === "error" ? "text-danger" : "text-muted",
              )}
              aria-live="polite"
            >
              {status === "saving" ? (
                <>
                  <Loader2 className="size-3 animate-spin" /> Autosaving…
                </>
              ) : dirty ? (
                <>Unsaved changes</>
              ) : status === "synced" ? (
                <>
                  <Check className="size-3 text-success" /> All changes saved
                </>
              ) : (
                <>
                  <Check className="size-3 text-success" /> Synced
                </>
              )}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" variant="ghost" size="icon" onClick={undo} disabled={past.length === 0} aria-label="Undo">
              <Undo2 />
            </Button>
            <Button type="button" variant="ghost" size="icon" onClick={redo} disabled={future.length === 0} aria-label="Redo">
              <Redo2 />
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCompareSource((current) => (current ? "" : compareOptions[0]?.source ?? ""))}
              aria-pressed={Boolean(compareTheme)}
            >
              <SplitSquareHorizontal /> Compare
            </Button>
            <Button type="button" variant="secondary" onClick={() => void persist(true)} disabled={savingVersion}>
              {savingVersion ? <Loader2 className="animate-spin" /> : <Save />} Save version
            </Button>
            <Button type="button" onClick={applyNow} disabled={!themeId || dirty}>
              <Sparkles /> Apply
            </Button>
            <details className="relative">
              <summary className="inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded-lg border border-border px-3 text-sm text-muted transition hover:text-foreground">
                <Download className="size-4" /> Export
                <ChevronDown className="size-3.5" />
              </summary>
              <div className="absolute right-0 z-30 mt-1 w-56 rounded-xl border border-border bg-[#131317] p-1.5 shadow-2xl">
                <button
                  type="button"
                  onClick={downloadJson}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-muted hover:bg-white/5 hover:text-foreground"
                >
                  <Download className="size-3.5" /> Download JSON
                </button>
                {themeId ? (
                  <a
                    href={themeExportUrl(themeId, "tokens")}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-muted hover:bg-white/5 hover:text-foreground"
                  >
                    <Download className="size-3.5" /> Download design tokens
                  </a>
                ) : null}
                {themeId ? (
                  <a
                    href={themeExportUrl(themeId, "zip")}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-muted hover:bg-white/5 hover:text-foreground"
                  >
                    <Download className="size-3.5" /> Download ZIP + Pages site
                  </a>
                ) : null}
                <button
                  type="button"
                  disabled={!themeId}
                  onClick={() => {
                    setGithubOpen(true);
                    setPublishResult(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-muted hover:bg-white/5 hover:text-foreground disabled:opacity-40"
                >
                  <Github className="size-3.5" /> Publish to GitHub
                </button>
                <Link
                  href="/dashboard/themes/import"
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-muted hover:bg-white/5 hover:text-foreground"
                >
                  <Upload className="size-3.5" /> Import a theme
                </Link>
              </div>
            </details>
          </div>
        </div>
      </div>

      {draftAvailable ? (
        <div className="flex flex-col justify-between gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-4 py-3 text-xs sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 text-[#FCD34D]">
            <Upload className="size-3.5" /> A local autosave draft was found for this theme.
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setTheme(draftAvailable);
                setDraftAvailable(null);
                toast.success("Draft restored");
              }}
            >
              Restore draft
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                window.localStorage.removeItem(draftKey);
                setDraftAvailable(null);
              }}
            >
              Discard
            </Button>
          </div>
        </div>
      ) : null}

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
          >
            {view === "editor" ? <Palette className="size-3.5" /> : <Eye className="size-3.5" />}
            {view}
          </button>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,430px)_minmax(0,1fr)]">
        {/* Controls */}
        <div
          className={cn(
            "rounded-2xl border border-border bg-card",
            mobileView === "preview" && "hidden xl:block",
          )}
        >
          <div className="flex flex-wrap gap-1 border-b border-border p-2" role="tablist">
            {TABS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={tab === entry.id}
                onClick={() => setTab(entry.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition",
                  tab === entry.id
                    ? "bg-white/[0.07] text-foreground"
                    : "text-muted hover:bg-white/[0.03] hover:text-foreground",
                )}
              >
                <entry.icon className="size-3.5" />
                {entry.label}
              </button>
            ))}
          </div>

          <div className="max-h-[calc(100vh-250px)] space-y-6 overflow-y-auto p-4">
            {tab === "colors" && (
              <PanelSection
                title="Color palette"
                description="These colors drive the generated README images, badges and preview."
              >
                <div className="grid grid-cols-2 gap-3">
                  <ColorField label="Background" value={theme.colors.background} onChange={(background) => patchColors({ background })} />
                  <ColorField label="Surface" value={theme.colors.surface} onChange={(surface) => patchColors({ surface })} />
                  <ColorField label="Cards" value={theme.colors.card} onChange={(card) => patchColors({ card })} />
                  <ColorField label="Borders" value={theme.colors.border} onChange={(border) => patchColors({ border })} />
                  <ColorField label="Primary" value={theme.colors.primary} onChange={(primary) => patchColors({ primary })} />
                  <ColorField label="Secondary" value={theme.colors.secondary} onChange={(secondary) => patchColors({ secondary })} />
                  <ColorField label="Accent" value={theme.colors.accent} onChange={(accent) => patchColors({ accent })} />
                  <ColorField label="Text primary" value={theme.colors.text} onChange={(text) => patchColors({ text })} />
                  <ColorField label="Text secondary" value={theme.colors.muted} onChange={(muted) => patchColors({ muted })} />
                  <ColorField label="Links" value={theme.colors.link} onChange={(link) => patchColors({ link })} />
                  <ColorField label="Buttons" value={theme.colors.button} onChange={(button) => patchColors({ button })} />
                  <ColorField label="Button text" value={theme.colors.buttonText} onChange={(buttonText) => patchColors({ buttonText })} />
                  <ColorField label="Badges" value={theme.colors.badge} onChange={(badge) => patchColors({ badge })} />
                  <ColorField label="Gradient from" value={theme.colors.gradientFrom} onChange={(gradientFrom) => patchColors({ gradientFrom })} />
                  <ColorField label="Gradient to" value={theme.colors.gradientTo} onChange={(gradientTo) => patchColors({ gradientTo })} />
                </div>
              </PanelSection>
            )}

            {tab === "typography" && (
              <PanelSection
                title="Typography"
                description="Preview-only: GitHub does not allow custom fonts inside a profile README."
              >
                <Field label="Font family" htmlFor="fontFamily">
                  <select
                    id="fontFamily"
                    value={theme.typography.fontFamily}
                    onChange={(event) => patchTypography({ fontFamily: event.target.value })}
                    className="input-base h-10 cursor-pointer"
                  >
                    {FONT_OPTIONS.map((font) => (
                      <option key={font.id} value={font.id}>
                        {font.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Heading weight" htmlFor="headingWeight">
                    <select
                      id="headingWeight"
                      value={theme.typography.headingWeight}
                      onChange={(event) => patchTypography({ headingWeight: Number(event.target.value) })}
                      className="input-base h-10 cursor-pointer"
                    >
                      {[400, 500, 600, 700, 800, 900].map((weight) => (
                        <option key={weight} value={weight}>
                          {weight}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Body weight" htmlFor="bodyWeight">
                    <select
                      id="bodyWeight"
                      value={theme.typography.bodyWeight}
                      onChange={(event) => patchTypography({ bodyWeight: Number(event.target.value) })}
                      className="input-base h-10 cursor-pointer"
                    >
                      {[300, 400, 500, 600, 700].map((weight) => (
                        <option key={weight} value={weight}>
                          {weight}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <RangeControl
                  label="Heading size"
                  value={theme.typography.headingSize}
                  min={20}
                  max={64}
                  suffix="px"
                  onChange={(headingSize) => patchTypography({ headingSize })}
                />
                <RangeControl
                  label="Body size"
                  value={theme.typography.bodySize}
                  min={12}
                  max={20}
                  suffix="px"
                  onChange={(bodySize) => patchTypography({ bodySize })}
                />
                <RangeControl
                  label="Letter spacing"
                  value={theme.typography.letterSpacing}
                  min={-1}
                  max={4}
                  step={0.1}
                  suffix="px"
                  onChange={(letterSpacing) => patchTypography({ letterSpacing })}
                />
                <RangeControl
                  label="Line height"
                  value={theme.typography.lineHeight}
                  min={1.2}
                  max={2}
                  step={0.05}
                  suffix=""
                  onChange={(lineHeight) => patchTypography({ lineHeight })}
                />
              </PanelSection>
            )}

            {tab === "components" && (
              <PanelSection
                title="Components & surfaces"
                description="Geometry, elevation and border styles used in previews and ZIP documentation."
              >
                <RangeControl
                  label="Border radius"
                  value={theme.components.borderRadius}
                  min={0}
                  max={32}
                  suffix="px"
                  onChange={(borderRadius) => patchComponents({ borderRadius })}
                />
                <RangeControl
                  label="Spacing scale"
                  value={theme.components.spacing}
                  min={8}
                  max={40}
                  suffix="px"
                  onChange={(spacing) => patchComponents({ spacing })}
                />
                <RangeControl
                  label="Border width"
                  value={theme.components.borderWidth}
                  min={0}
                  max={4}
                  suffix="px"
                  onChange={(borderWidth) => patchComponents({ borderWidth })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <ToggleRow label="Shadows" checked={theme.components.shadows} onChange={(shadows) => patchComponents({ shadows })} />
                  <ToggleRow label="Gradients" checked={theme.components.gradients} onChange={(gradients) => patchComponents({ gradients })} />
                  <ToggleRow label="Borders" checked={theme.components.borders} onChange={(borders) => patchComponents({ borders })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <SelectField
                    label="Divider"
                    value={theme.components.divider}
                    options={["none", "line", "dots", "gradient"]}
                    onChange={(divider) => patchComponents({ divider: divider as ThemeDocument["components"]["divider"] })}
                  />
                  <SelectField
                    label="Icons"
                    value={theme.components.icons}
                    options={["outline", "filled", "minimal"]}
                    onChange={(icons) => patchComponents({ icons: icons as ThemeDocument["components"]["icons"] })}
                  />
                  <SelectField
                    label="Badges"
                    value={theme.components.badges}
                    options={["flat", "flat-square", "plastic", "social"]}
                    onChange={(badges) => patchComponents({ badges: badges as ThemeDocument["components"]["badges"] })}
                  />
                  <SelectField
                    label="Buttons"
                    value={theme.components.buttons}
                    options={["solid", "outline", "ghost"]}
                    onChange={(buttons) => patchComponents({ buttons: buttons as ThemeDocument["components"]["buttons"] })}
                  />
                  <SelectField
                    label="Cards"
                    value={theme.components.cards}
                    options={["elevated", "flat", "glass"]}
                    onChange={(cards) => patchComponents({ cards: cards as ThemeDocument["components"]["cards"] })}
                  />
                </div>
              </PanelSection>
            )}

            {tab === "layout" && (
              <>
                <PanelSection
                  title="Composition"
                  description="Structure of the generated GitHub Pages site. GitHub README files keep a documented fallback because GitHub strips CSS."
                >
                  <SelectField
                    label="Composition"
                    value={theme.layout.composition}
                    options={THEME_COMPOSITIONS.map((entry) => entry.id)}
                    onChange={(composition) =>
                      patchLayout({ composition: composition as ThemeDocument["layout"]["composition"] })
                    }
                  />
                  <p className="text-[11px] text-muted">
                    {THEME_COMPOSITIONS.find((entry) => entry.id === theme.layout.composition)?.description}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <SelectField
                      label="Alignment"
                      value={theme.layout.align}
                      options={["left", "center"]}
                      onChange={(align) =>
                        patchLayout({ align: align as ThemeDocument["layout"]["align"] })
                      }
                    />
                    <SelectField
                      label="Density"
                      value={theme.layout.density}
                      options={["compact", "comfortable", "airy"]}
                      onChange={(density) =>
                        patchLayout({ density: density as ThemeDocument["layout"]["density"] })
                      }
                    />
                  </div>
                  <RangeControl
                    label="Content width"
                    value={theme.layout.maxWidth}
                    min={640}
                    max={1180}
                    suffix="px"
                    onChange={(maxWidth) => patchLayout({ maxWidth })}
                  />
                </PanelSection>

                <div className="grid grid-cols-2 gap-2">
                  {THEME_COMPOSITIONS.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => patchLayout({ composition: entry.id })}
                      aria-pressed={theme.layout.composition === entry.id}
                      className={cn(
                        "rounded-lg border p-2 text-left transition",
                        theme.layout.composition === entry.id
                          ? "border-accent/60 bg-accent/10"
                          : "border-border hover:border-[#3F3F46]",
                      )}
                    >
                      <span className="block text-[11px] font-medium">{entry.label}</span>
                      <span className="block text-[10px] leading-snug text-muted">{entry.description}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {tab === "motion" && (
              <>
                <PanelSection
                  title="Motion pack"
                  description="Independent from the palette: any pack works with any theme. CSS only, and disabled under prefers-reduced-motion."
                >
                  <div className="flex flex-wrap gap-1.5">
                    {ANIMATION_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.description}
                        onClick={() => patchAnimations({ preset: preset.id, entrance: "auto" })}
                        aria-pressed={theme.animations.preset === preset.id}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[11px] transition",
                          theme.animations.preset === preset.id
                            ? "border-accent/60 bg-accent/15 text-foreground"
                            : "border-border text-muted hover:text-foreground",
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <SelectField
                      label="Entrance"
                      value={theme.animations.entrance}
                      options={["auto", ...ANIMATION_ENTRANCES.map((entry) => entry.id)]}
                      onChange={(entrance) =>
                        patchAnimations({ entrance: entrance as ThemeDocument["animations"]["entrance"] })
                      }
                    />
                    <SelectField
                      label="Background"
                      value={theme.animations.background}
                      options={ANIMATION_BACKGROUNDS.map((entry) => entry.id)}
                      onChange={(background) =>
                        patchAnimations({
                          background: background as ThemeDocument["animations"]["background"],
                        })
                      }
                    />
                    <SelectField
                      label="Easing"
                      value={theme.animations.easing}
                      options={ANIMATION_EASINGS.map((entry) => entry.id)}
                      onChange={(easing) =>
                        patchAnimations({ easing: easing as ThemeDocument["animations"]["easing"] })
                      }
                    />
                    <SelectField
                      label="Trigger"
                      value={theme.animations.trigger}
                      options={ANIMATION_TRIGGERS.map((entry) => entry.id)}
                      onChange={(trigger) =>
                        patchAnimations({ trigger: trigger as ThemeDocument["animations"]["trigger"] })
                      }
                    />
                    <SelectField
                      label="Repeat"
                      value={theme.animations.repeat}
                      options={["once", "infinite"]}
                      onChange={(repeat) =>
                        patchAnimations({ repeat: repeat as ThemeDocument["animations"]["repeat"] })
                      }
                    />
                    <SelectField
                      label="Speed"
                      value={String(theme.animations.speed)}
                      options={["0.5", "0.8", "1", "1.2", "1.5", "2"]}
                      onChange={(speed) => patchAnimations({ speed: Number(speed) })}
                    />
                  </div>

                  <RangeControl
                    label="Duration"
                    value={theme.animations.durationMs}
                    min={100}
                    max={4000}
                    suffix="ms"
                    onChange={(durationMs) => patchAnimations({ durationMs })}
                  />
                  <RangeControl
                    label="Delay"
                    value={theme.animations.delayMs}
                    min={0}
                    max={2000}
                    suffix="ms"
                    onChange={(delayMs) => patchAnimations({ delayMs })}
                  />
                  <RangeControl
                    label="Intensity"
                    value={theme.animations.intensity}
                    min={0}
                    max={100}
                    suffix="%"
                    onChange={(intensity) => patchAnimations({ intensity })}
                  />
                </PanelSection>

                <PanelSection
                  title="Effects"
                  description="Overlay and texture effects. Up to six; the exported site is the full-fidelity renderer."
                >
                  <div className="flex flex-wrap gap-1.5">
                    {ANIMATION_EFFECTS.map((effect) => {
                      const active = theme.animations.effects.includes(effect.id);
                      return (
                        <button
                          key={effect.id}
                          type="button"
                          title={effect.description}
                          aria-pressed={active}
                          onClick={() =>
                            patchAnimations({
                              effects: toggleListValue(theme.animations.effects, effect.id, 6),
                            })
                          }
                          className={cn(
                            "rounded-full border px-2 py-1 text-[10px] transition",
                            active
                              ? "border-accent/60 bg-accent/15 text-foreground"
                              : "border-border text-muted hover:text-foreground",
                          )}
                        >
                          {effect.label}
                        </button>
                      );
                    })}
                  </div>
                </PanelSection>

                <PanelSection title="Interactions" description="Hover and pointer behaviour, applied to cards and buttons.">
                  <div className="flex flex-wrap gap-1.5">
                    {ANIMATION_INTERACTIONS.map((interaction) => {
                      const active = theme.animations.interactions.includes(interaction.id);
                      return (
                        <button
                          key={interaction.id}
                          type="button"
                          title={interaction.description}
                          aria-pressed={active}
                          onClick={() =>
                            patchAnimations({
                              interactions: toggleListValue(
                                theme.animations.interactions,
                                interaction.id,
                                5,
                              ),
                            })
                          }
                          className={cn(
                            "rounded-full border px-2 py-1 text-[10px] transition",
                            active
                              ? "border-accent/60 bg-accent/15 text-foreground"
                              : "border-border text-muted hover:text-foreground",
                          )}
                        >
                          {interaction.label}
                        </button>
                      );
                    })}
                  </div>
                </PanelSection>

                <PanelSection
                  title="Timeline"
                  description="Sequence animations per zone. A timeline entry overrides the entrance for its zone."
                >
                  <div className="space-y-2">
                    {theme.animations.timeline.map((entry, index) => (
                      <div key={`${entry.target}-${index}`} className="rounded-lg border border-border p-2">
                        <div className="flex items-center gap-2">
                          <select
                            value={entry.target}
                            aria-label="Timeline target"
                            onChange={(event) =>
                              commit((previous) => ({
                                ...previous,
                                animations: {
                                  ...previous.animations,
                                  timeline: previous.animations.timeline.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? {
                                          ...item,
                                          target: event.target.value as ThemeDocument["animations"]["timeline"][number]["target"],
                                        }
                                      : item,
                                  ),
                                },
                              }))
                            }
                            className="input-base h-8 flex-1 text-[11px]"
                          >
                            {ANIMATION_TIMELINE_TARGETS.map((target) => (
                              <option key={target.id} value={target.id}>
                                {target.label}
                              </option>
                            ))}
                          </select>
                          <select
                            value={entry.animation}
                            aria-label="Timeline animation"
                            onChange={(event) =>
                              commit((previous) => ({
                                ...previous,
                                animations: {
                                  ...previous.animations,
                                  timeline: previous.animations.timeline.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? {
                                          ...item,
                                          animation: event.target.value as ThemeDocument["animations"]["timeline"][number]["animation"],
                                        }
                                      : item,
                                  ),
                                },
                              }))
                            }
                            className="input-base h-8 flex-1 text-[11px]"
                          >
                            {ANIMATION_ENTRANCES.filter((item) => item.id !== "none").map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            aria-label="Remove timeline entry"
                            onClick={() =>
                              patchAnimations({
                                timeline: theme.animations.timeline.filter((_, itemIndex) => itemIndex !== index),
                              })
                            }
                            className="text-muted hover:text-danger"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <RangeControl
                            label="Start"
                            value={entry.startMs}
                            min={0}
                            max={4000}
                            suffix="ms"
                            onChange={(startMs) =>
                              patchAnimations({
                                timeline: theme.animations.timeline.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, startMs } : item,
                                ),
                              })
                            }
                          />
                          <RangeControl
                            label="Duration"
                            value={entry.durationMs}
                            min={100}
                            max={4000}
                            suffix="ms"
                            onChange={(durationMs) =>
                              patchAnimations({
                                timeline: theme.animations.timeline.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, durationMs } : item,
                                ),
                              })
                            }
                          />
                        </div>
                      </div>
                    ))}
                    {theme.animations.timeline.length < 8 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          patchAnimations({
                            timeline: [
                              ...theme.animations.timeline,
                              {
                                target: "cards",
                                animation: "fade-up",
                                startMs: theme.animations.timeline.length * 150,
                                durationMs: 700,
                              },
                            ],
                          })
                        }
                      >
                        Add timeline entry
                      </Button>
                    ) : null}
                  </div>
                </PanelSection>
              </>
            )}

            {tab === "banner" && (
              <>
                <PanelSection title="Banner" description="Used in the README header.">
                  <SelectField
                    label="Variant"
                    value={theme.banner.variant}
                    options={["gradient", "waving", "typing", "image", "minimal"]}
                    onChange={(variant) => patchBanner({ variant: variant as ThemeDocument["banner"]["variant"] })}
                  />
                  {theme.banner.variant === "image" ? (
                    <Field label="Image URL" htmlFor="bannerImage" hint="Must be an https URL.">
                      <Input
                        id="bannerImage"
                        value={theme.banner.imageUrl}
                        onChange={(event) => patchBanner({ imageUrl: event.target.value })}
                        placeholder="https://…/banner.png"
                        maxLength={500}
                      />
                    </Field>
                  ) : null}
                  <RangeControl
                    label="Banner height"
                    value={theme.banner.height}
                    min={100}
                    max={300}
                    suffix="px"
                    onChange={(height) => patchBanner({ height })}
                  />
                </PanelSection>

                <PanelSection
                  title="Widgets"
                  description="Defaults for new skins. Applying this theme to an existing skin never changes your widget choices."
                >
                  <div className="grid grid-cols-1 gap-2">
                    <ToggleRow label="GitHub Stats" checked={theme.widgets.stats} onChange={(stats) => patchWidgets({ stats })} />
                    <ToggleRow label="Top Languages" checked={theme.widgets.languages} onChange={(languages) => patchWidgets({ languages })} />
                    <ToggleRow label="Streak Stats" checked={theme.widgets.streak} onChange={(streak) => patchWidgets({ streak })} />
                    <ToggleRow label="Trophies" checked={theme.widgets.trophies} onChange={(trophies) => patchWidgets({ trophies })} />
                    <ToggleRow label="Activity Graph" checked={theme.widgets.activity} onChange={(activity) => patchWidgets({ activity })} />
                    <ToggleRow label="Visitor Counter" checked={theme.widgets.visitors} onChange={(visitors) => patchWidgets({ visitors })} />
                    <ToggleRow label="Show icons in stats" checked={theme.widgets.showIcons} onChange={(showIcons) => patchWidgets({ showIcons })} />
                  </div>
                  <SelectField
                    label="Widget layout"
                    value={theme.widgets.layout}
                    options={["compact", "normal"]}
                    onChange={(layout) => patchWidgets({ layout: layout as ThemeDocument["widgets"]["layout"] })}
                  />
                </PanelSection>
              </>
            )}

            {tab === "meta" && (
              <>
                <PanelSection title="Theme details" description="Metadata exported with the theme.">
                  <Field label="Description" htmlFor="themeDescription">
                    <Textarea
                      id="themeDescription"
                      value={theme.description}
                      onChange={(event) => patch("description", event.target.value)}
                      rows={3}
                      maxLength={400}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <SelectField
                      label="Category"
                      value={theme.category}
                      options={THEME_CATEGORIES.map((entry) => entry.id)}
                      labels={Object.fromEntries(THEME_CATEGORIES.map((entry) => [entry.id, entry.label]))}
                      onChange={(category) => patch("category", category as ThemeDocument["category"])}
                    />
                    <Field label="Version" htmlFor="themeVersion">
                      <Input
                        id="themeVersion"
                        value={theme.version}
                        onChange={(event) => patch("version", event.target.value)}
                        className="h-10"
                      />
                    </Field>
                  </div>
                  <Field label="Tags" htmlFor="themeTags" hint="Comma separated, max 8.">
                    <Input
                      id="themeTags"
                      value={theme.tags.join(", ")}
                      onChange={(event) =>
                        patch(
                          "tags",
                          event.target.value
                            .split(",")
                            .map((tag) => tag.trim())
                            .filter(Boolean)
                            .slice(0, 8),
                        )
                      }
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Author" htmlFor="themeAuthor">
                      <Input
                        id="themeAuthor"
                        value={theme.author}
                        onChange={(event) => patch("author", event.target.value)}
                        className="h-10"
                      />
                    </Field>
                    <SelectField
                      label="License"
                      value={theme.license}
                      options={["MIT", "Apache-2.0", "CC0-1.0", "CC-BY-4.0", "Proprietary"]}
                      onChange={(license) => patch("license", license as ThemeDocument["license"])}
                    />
                  </div>
                </PanelSection>

                {themeId ? (
                  <PanelSection title="Version history" description="Restoring creates a new version.">
                    {versions.length === 0 ? (
                      <p className="text-xs text-muted">No snapshot yet. Use “Save version”.</p>
                    ) : (
                      <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                        {versions.map((version) => (
                          <li key={version.id} className="flex items-center justify-between gap-2 px-3 py-2">
                            <div className="min-w-0">
                              <p className="text-xs">
                                v{version.version}
                                <span className="ml-2 text-[10px] text-muted">
                                  {formatDate(version.createdAt)}
                                </span>
                              </p>
                              <p className="truncate text-[10px] text-muted">{version.message ?? "Snapshot"}</p>
                            </div>
                            <Button type="button" size="sm" variant="ghost" onClick={() => restore(version.id)}>
                              <RotateCcw /> Restore
                            </Button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </PanelSection>
                ) : null}
              </>
            )}

            {tab === "advanced" && (
              <>
                <PanelSection
                  title="Advanced JSON"
                  description="Edit the raw theme document. Validated against schema v1 before applying."
                >
                  <Textarea
                    value={jsonText}
                    onChange={(event) => setJsonText(event.target.value)}
                    rows={16}
                    className="font-mono text-[11px]"
                    aria-label="Theme JSON"
                    spellCheck={false}
                  />
                  {jsonError ? <p className="text-[11px] text-danger">{jsonError}</p> : null}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setJsonText(JSON.stringify(theme, null, 2));
                        setJsonError(null);
                      }}
                    >
                      <Wand2 /> Load current
                    </Button>
                    <Button type="button" size="sm" variant="secondary" onClick={applyJson}>
                      Apply JSON
                    </Button>
                  </div>
                </PanelSection>

                <PanelSection
                  title="Custom CSS variables"
                  description="Preview-only tokens. Values cannot contain ; { } < or >."
                >
                  <div className="space-y-2">
                    {Object.entries(theme.advanced.cssVariables).map(([name, value]) => (
                      <div key={name} className="flex items-center gap-2">
                        <code className="flex-1 truncate rounded bg-white/[0.05] px-2 py-1 text-[10px]">{name}</code>
                        <span className="text-[10px] text-muted">{value}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${name}`}
                          onClick={() =>
                            commit((previous) => {
                              const nextVariables = { ...previous.advanced.cssVariables };
                              delete nextVariables[name];
                              return {
                                ...previous,
                                advanced: { ...previous.advanced, cssVariables: nextVariables },
                              };
                            })
                          }
                          className="text-muted hover:text-danger"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                    <CssVariableForm
                      onAdd={(name, value) =>
                        commit((previous) => ({
                          ...previous,
                          advanced: {
                            ...previous.advanced,
                            cssVariables: { ...previous.advanced.cssVariables, [name]: value },
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <SelectField
                      label="Markdown style"
                      value={theme.advanced.markdownStyle}
                      options={["modern", "classic", "brutalist", "soft"]}
                      onChange={(markdownStyle) =>
                        patch("advanced", {
                          ...theme.advanced,
                          markdownStyle: markdownStyle as ThemeDocument["advanced"]["markdownStyle"],
                        })
                      }
                    />
                    <SelectField
                      label="Section style"
                      value={theme.advanced.sectionStyle}
                      options={["plain", "boxed", "underlined"]}
                      onChange={(sectionStyle) =>
                        patch("advanced", {
                          ...theme.advanced,
                          sectionStyle: sectionStyle as ThemeDocument["advanced"]["sectionStyle"],
                        })
                      }
                    />
                  </div>
                </PanelSection>

              </>
            )}
          </div>
        </div>

        {/* Preview */}
        <div className={cn("min-w-0", mobileView === "editor" && "hidden xl:block")}>
          <div className="xl:sticky xl:top-[84px]">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted">
                <Eye className="size-3.5" /> Live GitHub preview
              </p>
              {compareSource ? (
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="text-muted">Compare with</span>
                  <select
                    value={compareSource}
                    onChange={(event) => setCompareSource(event.target.value)}
                    className="input-base h-7 w-auto cursor-pointer py-0 text-[11px]"
                    aria-label="Compare with theme"
                  >
                    {compareOptions.map((option) => (
                      <option key={option.source} value={option.source}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setCompareSource("")}
                    className="text-muted hover:text-foreground"
                    aria-label="Stop comparing"
                  >
                    ×
                  </button>
                </div>
              ) : null}
            </div>

            <div className="max-h-[calc(100vh-150px)] overflow-y-auto rounded-2xl border border-border bg-[#0B0B0E] p-2">
              {compareTheme ? (
                <ThemeCompare
                  left={theme}
                  right={compareTheme}
                  leftLabel={theme.name}
                  rightLabel={compareTheme.name}
                />
              ) : (
                <ThemePreview theme={theme} />
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-[#7A7A85]">
              <span>
                {themeId ? `Theme ${themeId}` : "Draft — not saved yet"} · schema {theme.schemaVersion}
              </span>
              <span>⌘S save · ⌘Z undo</span>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={githubOpen} onOpenChange={setGithubOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Github className="size-4" /> Publish theme to GitHub
            </DialogTitle>
            <DialogDescription>
              Creates (or updates) a public repository containing `theme.json`, a README and the
              theme documentation. Requires the `public_repo` scope.
            </DialogDescription>
          </DialogHeader>

          {publishResult ? (
            <div className="space-y-3">
              <div className="rounded-lg border border-success/30 bg-success/10 p-3 text-xs text-success">
                Theme published successfully.
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm">
                  <a href={publishResult.repoUrl} target="_blank" rel="noreferrer">
                    View repository <ExternalLink />
                  </a>
                </Button>
                <Button asChild size="sm" variant="secondary">
                  <a href={publishResult.commitUrl} target="_blank" rel="noreferrer">
                    View commit
                  </a>
                </Button>
              </div>
            </div>
          ) : (
            <>
              <Field label="Repository name" htmlFor="repoName" hint="Lowercase letters, digits and dashes.">
                <Input
                  id="repoName"
                  value={repoName}
                  onChange={(event) => setRepoName(event.target.value)}
                  placeholder={`${theme.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-theme`}
                />
              </Field>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setGithubOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" onClick={publishToGithub} disabled={publishing}>
                  {publishing ? <Loader2 className="animate-spin" /> : <Github />} Publish
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RangeControl({
  label,
  value,
  min,
  max,
  step = 1,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix: string;
  onChange: (value: number) => void;
}) {
  return (
    <Field label={`${label} — ${value}${suffix}`}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full accent-[#7C5CFC]"
        aria-label={label}
      />
    </Field>
  );
}

function SelectField({
  label,
  value,
  options,
  labels,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  labels?: Record<string, string>;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="input-base h-10 cursor-pointer capitalize"
        aria-label={label}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {labels?.[option] ?? option}
          </option>
        ))}
      </select>
    </Field>
  );
}

function CssVariableForm({ onAdd }: { onAdd: (name: string, value: string) => void }) {
  const [name, setName] = useState("--");
  const [value, setValue] = useState("");
  return (
    <div className="flex items-end gap-2">
      <Field label="Variable" className="flex-1">
        <Input value={name} onChange={(event) => setName(event.target.value)} className="h-9 font-mono text-xs" />
      </Field>
      <Field label="Value" className="flex-1">
        <Input value={value} onChange={(event) => setValue(event.target.value)} className="h-9 font-mono text-xs" />
      </Field>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        onClick={() => {
          if (!/^--[a-z0-9-]{1,40}$/.test(name)) {
            toast.error("Use a name like --my-variable.");
            return;
          }
          if (/[;{}<>]/.test(value)) {
            toast.error("Invalid characters in the value.");
            return;
          }
          onAdd(name, value);
          setName("--");
          setValue("");
        }}
      >
        Add
      </Button>
    </div>
  );
}
