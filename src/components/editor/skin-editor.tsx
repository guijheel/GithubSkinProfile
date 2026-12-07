"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Boxes,
  Check,
  Eye,
  FileCode2,
  Image as ImageIcon,
  Layers,
  Loader2,
  Palette,
  Plus,
  Save,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { GithubPreview } from "@/components/github-preview";
import { ApplyToGithub } from "@/components/dashboard/apply-to-github";
import { AiGeneratorDialog } from "@/components/editor/ai-generator-dialog";
import { ColorField, Field, PanelSection, ToggleRow } from "@/components/editor/fields";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea } from "@/components/ui/input";
import type { SkinConfig } from "@/lib/skin/schema";
import { SOCIAL_PLATFORMS, THEME_PRESETS, validateSkinConfig } from "@/lib/skin/schema";
import { TECH_CATALOG } from "@/lib/skin/catalog";
import { renderReadme } from "@/lib/skin/render";
import { updateSkin } from "@/server/actions/skins";
import { cn } from "@/lib/utils";

type EditorProfile = {
  username: string;
  name: string | null;
  avatar: string | null;
  bio: string | null;
  location: string | null;
  blog: string | null;
  email: string | null;
};

type EditorSkin = {
  id: string;
  name: string;
  description: string | null;
  config: SkinConfig;
  isActive: boolean;
  isPublic: boolean;
  slug: string;
};

type EditorStats = {
  followers: number;
  following: number;
  repos: number;
};

const TABS = [
  { id: "identity", label: "Identity", icon: User },
  { id: "theme", label: "Theme", icon: Palette },
  { id: "header", label: "Header", icon: ImageIcon },
  { id: "widgets", label: "Widgets", icon: Boxes },
  { id: "content", label: "Content", icon: FileCode2 },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function SkinEditor({
  skin,
  profile,
  stats,
  autoSync = false,
}: {
  skin: EditorSkin;
  profile: EditorProfile;
  stats: EditorStats;
  autoSync?: boolean;
}) {
  const router = useRouter();
  const [config, setConfig] = useState<SkinConfig>(skin.config);
  const [name, setName] = useState(skin.name);
  const [description, setDescription] = useState(skin.description ?? "");
  const [tab, setTab] = useState<TabId>("identity");
  const [mobileView, setMobileView] = useState<"editor" | "preview">("editor");
  const [saving, setSaving] = useState(false);
  const [applySignal, setApplySignal] = useState(0);
  const [savedSnapshot, setSavedSnapshot] = useState(
    JSON.stringify({ config: skin.config, name: skin.name, description: skin.description ?? "" }),
  );

  const snapshot = JSON.stringify({ config, name, description });
  const dirty = snapshot !== savedSnapshot;

  const readme = useMemo(
    () =>
      renderReadme(config, {
        username: profile.username,
        name: profile.name,
        avatar: profile.avatar,
        bio: profile.bio,
        location: profile.location,
        blog: profile.blog,
        email: profile.email,
      }),
    [config, profile],
  );

  async function save() {
    const validation = validateSkinConfig(config);
    if (!validation.success) {
      const issue = validation.error.issues[0];
      toast.error(`Invalid field: ${issue?.path.join(".") || "config"} — ${issue?.message}`);
      return;
    }
    if (!name.trim()) {
      toast.error("Give your skin a name.");
      return;
    }

    setSaving(true);
    const response = await updateSkin({
      id: skin.id,
      name: name.trim(),
      description,
      config,
    });
    setSaving(false);

    if (!response.ok) {
      toast.error(response.error);
      return;
    }
    setSavedSnapshot(snapshot);
    toast.success("Skin saved");
    router.refresh();

    // One-Click Sync: open the publish confirmation right away. Nothing is sent
    // to GitHub until the user reviews the diff and confirms.
    if (autoSync) setApplySignal((value) => value + 1);
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (dirty) void save();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the handler only needs the latest dirty/saving/snapshot state; save() is recreated on every render and would rebind the listener each time.
  }, [dirty, saving, snapshot]);

  function updateIdentity(patch: Partial<SkinConfig["identity"]>) {
    setConfig((prev) => ({ ...prev, identity: { ...prev.identity, ...patch } }));
  }

  function updateTheme(patch: Partial<SkinConfig["theme"]>) {
    setConfig((prev) => ({ ...prev, theme: { ...prev.theme, ...patch } }));
  }

  function updateHeader(patch: Partial<SkinConfig["header"]>) {
    setConfig((prev) => ({ ...prev, header: { ...prev.header, ...patch } }));
  }

  function setWidget<K extends keyof SkinConfig["widgets"]>(
    key: K,
    patch: Partial<SkinConfig["widgets"][K]>,
  ) {
    setConfig((prev) => {
      const nextWidgets = {
        ...prev.widgets,
        [key]: { ...(prev.widgets[key] as Record<string, unknown>), ...patch },
      } as SkinConfig["widgets"];
      return { ...prev, widgets: nextWidgets };
    });
  }

  function toggleTech(techId: string) {
    setConfig((prev) => ({
      ...prev,
      techStack: prev.techStack.includes(techId)
        ? prev.techStack.filter((entry) => entry !== techId)
        : [...prev.techStack, techId],
    }));
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <Link href="/dashboard/skins" className="flex items-center gap-1.5 hover:text-foreground">
            <ArrowLeft className="size-3.5" /> My skins
          </Link>
          <span className="text-[#3F3F46]">/</span>
          <span className="text-foreground">{name || "Untitled"}</span>
          {skin.isActive ? <Badge variant="success">Active</Badge> : null}
          {skin.isPublic ? <Badge variant="accent">Shared</Badge> : null}
        </div>

        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              aria-label="Skin name"
              className="h-9 max-w-xs text-sm font-semibold"
            />
            {dirty ? <span className="text-[11px] text-[#FBBF24]">Unsaved changes</span> : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AiGeneratorDialog
              onGenerated={(markdown) => {
                setConfig((prev) => ({ ...prev, customMarkdown: markdown }));
                setTab("content");
                toast.success("Draft inserted into Markdown — review it before saving");
              }}
            />
            <Button type="button" variant="secondary" onClick={save} disabled={saving || !dirty}>
              {saving ? <Loader2 className="animate-spin" /> : dirty ? <Save /> : <Check />}
              {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
            </Button>
            <div title={dirty ? "Save your changes before publishing" : undefined}>
              <ApplyToGithub
                skinId={skin.id}
                label="Apply to GitHub"
                disabled={dirty}
                openSignal={applySignal}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile view switch */}
      <div className="flex gap-1 rounded-lg border border-border bg-surface p-1 lg:hidden">
        {(["editor", "preview"] as const).map((view) => (
          <button
            key={view}
            type="button"
            onClick={() => setMobileView(view)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium capitalize transition",
              mobileView === view ? "bg-[#242429] text-foreground" : "text-muted",
            )}
            aria-pressed={mobileView === view}
          >
            {view === "editor" ? <Boxes className="size-3.5" /> : <Eye className="size-3.5" />}
            {view}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        {/* Editor panel */}
        <div
          className={cn(
            "rounded-2xl border border-border bg-card",
            mobileView === "preview" && "hidden lg:block",
          )}
        >
          <div className="flex flex-wrap gap-1 border-b border-border p-2" role="tablist">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition",
                  tab === item.id
                    ? "bg-white/[0.07] text-foreground"
                    : "text-muted hover:bg-white/[0.03] hover:text-foreground",
                )}
              >
                <item.icon className="size-3.5" />
                {item.label}
              </button>
            ))}
          </div>

          <div className="max-h-[calc(100vh-260px)] space-y-6 overflow-y-auto p-4 lg:max-h-[calc(100vh-230px)]">
            {tab === "identity" && (
              <>
                <PanelSection
                  title="Profile identity"
                  description="These fields override your GitHub profile in the README."
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Display name" htmlFor="displayName">
                      <Input
                        id="displayName"
                        value={config.identity.displayName}
                        onChange={(event) => updateIdentity({ displayName: event.target.value })}
                        placeholder={profile.name ?? profile.username}
                        maxLength={80}
                      />
                    </Field>
                    <Field label="Headline" htmlFor="headline">
                      <Input
                        id="headline"
                        value={config.identity.headline}
                        onChange={(event) => updateIdentity({ headline: event.target.value })}
                        placeholder="Full-stack engineer & product builder"
                        maxLength={140}
                      />
                    </Field>
                  </div>
                  <Field label="Bio" htmlFor="bio" hint="Shown in the About section when it has no body.">
                    <Textarea
                      id="bio"
                      value={config.identity.bio}
                      onChange={(event) => updateIdentity({ bio: event.target.value })}
                      placeholder="I build tools for developers."
                      rows={3}
                      maxLength={800}
                    />
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Location" htmlFor="location">
                      <Input
                        id="location"
                        value={config.identity.location}
                        onChange={(event) => updateIdentity({ location: event.target.value })}
                        placeholder="Berlin, Germany"
                        maxLength={80}
                      />
                    </Field>
                    <Field label="Website" htmlFor="website">
                      <Input
                        id="website"
                        value={config.identity.website}
                        onChange={(event) => updateIdentity({ website: event.target.value })}
                        placeholder="your-site.dev"
                        maxLength={200}
                      />
                    </Field>
                  </div>
                  <Field label="Contact email" htmlFor="email">
                    <Input
                      id="email"
                      type="email"
                      value={config.identity.email}
                      onChange={(event) => updateIdentity({ email: event.target.value })}
                      placeholder="you@example.com"
                      maxLength={140}
                    />
                  </Field>
                </PanelSection>

                <PanelSection title="Social links" description="Rendered as linked shields badges.">
                  <div className="space-y-2">
                    {config.identity.socials.map((social, index) => (
                      <div key={`${social.platform}-${index}`} className="flex gap-2">
                        <select
                          value={social.platform}
                          onChange={(event) =>
                            updateIdentity({
                              socials: config.identity.socials.map((entry, position) =>
                                position === index
                                  ? { ...entry, platform: event.target.value as typeof entry.platform }
                                  : entry,
                              ),
                            })
                          }
                          className="input-base h-9 w-[130px] shrink-0 cursor-pointer text-xs"
                          aria-label="Platform"
                        >
                          {SOCIAL_PLATFORMS.map((platform) => (
                            <option key={platform.id} value={platform.id}>
                              {platform.label}
                            </option>
                          ))}
                        </select>
                        <Input
                          value={social.url}
                          onChange={(event) =>
                            updateIdentity({
                              socials: config.identity.socials.map((entry, position) =>
                                position === index ? { ...entry, url: event.target.value } : entry,
                              ),
                            })
                          }
                          placeholder="https://…"
                          className="h-9 text-xs"
                          aria-label="Profile URL"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateIdentity({
                              socials: config.identity.socials.filter(
                                (_, position) => position !== index,
                              ),
                            })
                          }
                          className="grid size-9 shrink-0 place-items-center rounded-lg border border-border text-muted hover:border-danger/40 hover:text-danger"
                          aria-label="Remove social link"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                    {config.identity.socials.length < 10 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          updateIdentity({
                            socials: [
                              ...config.identity.socials,
                              { platform: "github", url: "" },
                            ],
                          })
                        }
                      >
                        <Plus /> Add social link
                      </Button>
                    )}
                  </div>
                </PanelSection>

                <Field label="Skin description" htmlFor="description">
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="What makes this skin yours?"
                    rows={2}
                    maxLength={300}
                  />
                </Field>
              </>
            )}

            {tab === "theme" && (
              <>
                <PanelSection
                  title="Palette"
                  description="Colors drive the generated images (stats, banners, badges). GitHub does not allow custom CSS."
                >
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {THEME_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => updateTheme({ ...preset.colors })}
                        className="group rounded-lg border border-border bg-white/[0.02] p-2 text-left transition hover:border-accent/40"
                      >
                        <span className="flex h-8 overflow-hidden rounded">
                          {[
                            preset.colors.background,
                            preset.colors.accent,
                            preset.colors.badge,
                            preset.colors.text,
                          ].map((color) => (
                            <span key={color} className="flex-1" style={{ background: color }} />
                          ))}
                        </span>
                        <span className="mt-1.5 block truncate text-[10px] text-muted group-hover:text-foreground">
                          {preset.name}
                        </span>
                      </button>
                    ))}
                  </div>

                  <Field label="Mode" htmlFor="mode">
                    <select
                      id="mode"
                      value={config.theme.mode}
                      onChange={(event) =>
                        updateTheme({ mode: event.target.value as SkinConfig["theme"]["mode"] })
                      }
                      className="input-base h-10 cursor-pointer"
                    >
                      <option value="dark">Dark</option>
                      <option value="light">Light</option>
                    </select>
                  </Field>

                  <div className="grid grid-cols-2 gap-3">
                    <ColorField
                      label="Accent"
                      value={config.theme.accent}
                      onChange={(accent) => updateTheme({ accent })}
                    />
                    <ColorField
                      label="Title"
                      value={config.theme.title}
                      onChange={(title) => updateTheme({ title })}
                    />
                    <ColorField
                      label="Body text"
                      value={config.theme.text}
                      onChange={(text) => updateTheme({ text })}
                    />
                    <ColorField
                      label="Badges"
                      value={config.theme.badge}
                      onChange={(badge) => updateTheme({ badge })}
                    />
                    <ColorField
                      label="Background"
                      value={config.theme.background}
                      onChange={(background) => updateTheme({ background })}
                    />
                    <ColorField
                      label="Border"
                      value={config.theme.border}
                      onChange={(border) => updateTheme({ border })}
                    />
                  </div>

                  <Field label="Section divider" htmlFor="divider">
                    <select
                      id="divider"
                      value={config.theme.divider}
                      onChange={(event) =>
                        updateTheme({
                          divider: event.target.value as SkinConfig["theme"]["divider"],
                        })
                      }
                      className="input-base h-10 cursor-pointer"
                    >
                      <option value="gradient">Gradient bar</option>
                      <option value="line">Thin line</option>
                      <option value="dots">Dots</option>
                      <option value="none">None</option>
                    </select>
                  </Field>
                </PanelSection>
              </>
            )}

            {tab === "header" && (
              <>
                <PanelSection
                  title="Header style"
                  description="Choose how your name is introduced at the top of the profile."
                >
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "banner", label: "Waving banner" },
                      { id: "gradient", label: "Gradient banner" },
                      { id: "typing", label: "Typing animation" },
                      { id: "minimal", label: "Minimal" },
                    ].map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() =>
                          updateHeader({
                            variant: option.id as SkinConfig["header"]["variant"],
                          })
                        }
                        className={cn(
                          "rounded-lg border px-3 py-2 text-xs transition",
                          config.header.variant === option.id
                            ? "border-accent/50 bg-accent/10 text-foreground"
                            : "border-border bg-white/[0.02] text-muted hover:text-foreground",
                        )}
                        aria-pressed={config.header.variant === option.id}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>

                  {config.header.variant === "banner" && (
                    <Field
                      label="Banner image URL"
                      htmlFor="bannerUrl"
                      hint="Leave empty to use the generated gradient banner."
                    >
                      <Input
                        id="bannerUrl"
                        value={config.header.bannerUrl}
                        onChange={(event) => updateHeader({ bannerUrl: event.target.value })}
                        placeholder="https://…/banner.png"
                        maxLength={500}
                      />
                    </Field>
                  )}

                  <Field
                    label="Typing lines"
                    htmlFor="typing"
                    hint="One line per row, up to 5 lines."
                  >
                    <Textarea
                      id="typing"
                      value={config.header.typingLines.join("\n")}
                      onChange={(event) =>
                        updateHeader({
                          typingLines: event.target.value
                            .split("\n")
                            .map((line) => line.replace(/\r/g, ""))
                            .slice(0, 5),
                        })
                      }
                      placeholder={"Full-stack developer\nOpen source contributor"}
                      rows={3}
                    />
                  </Field>

                  <Field label="Tagline under your name" htmlFor="subtitle">
                    <Input
                      id="subtitle"
                      value={config.header.subtitle}
                      onChange={(event) => updateHeader({ subtitle: event.target.value })}
                      placeholder="Currently building developer tools"
                      maxLength={140}
                    />
                  </Field>

                  <ToggleRow
                    label="Show avatar in header"
                    description="Uses your GitHub avatar."
                    checked={config.header.showAvatar}
                    onChange={(showAvatar) => updateHeader({ showAvatar })}
                  />

                  {config.header.showAvatar && (
                    <Field label={`Avatar size — ${config.header.avatarSize}px`} htmlFor="avatarSize">
                      <input
                        id="avatarSize"
                        type="range"
                        min={60}
                        max={220}
                        step={2}
                        value={config.header.avatarSize}
                        onChange={(event) =>
                          updateHeader({ avatarSize: Number(event.target.value) })
                        }
                        className="w-full accent-[#7C5CFC]"
                      />
                    </Field>
                  )}
                </PanelSection>
              </>
            )}

            {tab === "widgets" && (
              <>
                <PanelSection
                  title="README widgets"
                  description="Each widget is generated from a real public service."
                >
                  <ToggleRow
                    label="GitHub Stats"
                    description="Stars, commits, PRs and issues."
                    checked={config.widgets.stats.enabled}
                    onChange={(enabled) => setWidget("stats", { enabled })}
                  />
                  {config.widgets.stats.enabled && (
                    <div className="space-y-2 pl-1">
                      <ToggleRow
                        label="Show icons"
                        checked={config.widgets.stats.showIcons}
                        onChange={(showIcons) => setWidget("stats", { showIcons })}
                      />
                      <ToggleRow
                        label="Include all commits"
                        checked={config.widgets.stats.includeAllCommits}
                        onChange={(includeAllCommits) =>
                          setWidget("stats", { includeAllCommits })
                        }
                      />
                    </div>
                  )}

                  <ToggleRow
                    label="Top Languages"
                    checked={config.widgets.languages.enabled}
                    onChange={(enabled) => setWidget("languages", { enabled })}
                  />
                  {config.widgets.languages.enabled && (
                    <div className="grid grid-cols-2 gap-3 pl-1">
                      <Field label="Layout" htmlFor="langLayout">
                        <select
                          id="langLayout"
                          value={config.widgets.languages.layout}
                          onChange={(event) =>
                            setWidget("languages", {
                              layout: event.target.value as "compact" | "normal",
                            })
                          }
                          className="input-base h-9 cursor-pointer text-xs"
                        >
                          <option value="compact">Compact</option>
                          <option value="normal">Normal</option>
                        </select>
                      </Field>
                      <Field label="Count" htmlFor="langCount">
                        <Input
                          id="langCount"
                          type="number"
                          min={3}
                          max={20}
                          value={config.widgets.languages.count}
                          onChange={(event) =>
                            setWidget("languages", { count: Number(event.target.value) })
                          }
                          className="h-9"
                        />
                      </Field>
                    </div>
                  )}

                  <ToggleRow
                    label="Streak Stats"
                    checked={config.widgets.streak.enabled}
                    onChange={(enabled) => setWidget("streak", { enabled })}
                  />

                  <ToggleRow
                    label="Trophies"
                    checked={config.widgets.trophies.enabled}
                    onChange={(enabled) => setWidget("trophies", { enabled })}
                  />
                  {config.widgets.trophies.enabled && (
                    <Field label="Columns" htmlFor="trophyColumns">
                      <Input
                        id="trophyColumns"
                        type="number"
                        min={3}
                        max={8}
                        value={config.widgets.trophies.columns}
                        onChange={(event) =>
                          setWidget("trophies", { columns: Number(event.target.value) })
                        }
                        className="h-9"
                      />
                    </Field>
                  )}

                  <ToggleRow
                    label="Activity Graph"
                    checked={config.widgets.activity.enabled}
                    onChange={(enabled) => setWidget("activity", { enabled })}
                  />
                  {config.widgets.activity.enabled && (
                    <Field label="Days" htmlFor="activityDays">
                      <Input
                        id="activityDays"
                        type="number"
                        min={7}
                        max={90}
                        value={config.widgets.activity.days}
                        onChange={(event) =>
                          setWidget("activity", { days: Number(event.target.value) })
                        }
                        className="h-9"
                      />
                    </Field>
                  )}

                  <ToggleRow
                    label="Visitor counter"
                    checked={config.widgets.visitors.enabled}
                    onChange={(enabled) => setWidget("visitors", { enabled })}
                  />
                  {config.widgets.visitors.enabled && (
                    <Field label="Counter label" htmlFor="visitorLabel">
                      <Input
                        id="visitorLabel"
                        value={config.widgets.visitors.label}
                        onChange={(event) => setWidget("visitors", { label: event.target.value })}
                        maxLength={40}
                        className="h-9"
                      />
                    </Field>
                  )}

                  <ToggleRow
                    label="Social badges"
                    checked={config.widgets.socialBadges.enabled}
                    onChange={(enabled) => setWidget("socialBadges", { enabled })}
                  />
                </PanelSection>

                <PanelSection title="Tech stack" description="Select the technologies to display.">
                  <div className="flex max-h-60 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-border p-2">
                    {TECH_CATALOG.map((tech) => {
                      const selected = config.techStack.includes(tech.id);
                      return (
                        <button
                          key={tech.id}
                          type="button"
                          onClick={() => toggleTech(tech.id)}
                          aria-pressed={selected}
                          className={cn(
                            "rounded-full border px-2.5 py-1 text-[11px] transition",
                            selected
                              ? "border-accent/40 bg-accent/15 text-[#C9BCFF]"
                              : "border-border text-muted hover:border-[#3F3F46] hover:text-foreground",
                          )}
                        >
                          {tech.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-[#7A7A85]">
                    {config.techStack.length} selected · max 40
                  </p>
                </PanelSection>
              </>
            )}

            {tab === "content" && (
              <>
                <PanelSection title="About section" description="Markdown is supported.">
                  <ToggleRow
                    label="Enable About section"
                    checked={config.about.enabled}
                    onChange={(enabled) =>
                      setConfig((prev) => ({ ...prev, about: { ...prev.about, enabled } }))
                    }
                  />
                  <Field label="Section title" htmlFor="aboutTitle">
                    <Input
                      id="aboutTitle"
                      value={config.about.title}
                      onChange={(event) =>
                        setConfig((prev) => ({
                          ...prev,
                          about: { ...prev.about, title: event.target.value },
                        }))
                      }
                      maxLength={100}
                    />
                  </Field>
                  <Field label="Body" htmlFor="aboutBody">
                    <Textarea
                      id="aboutBody"
                      value={config.about.body}
                      onChange={(event) =>
                        setConfig((prev) => ({
                          ...prev,
                          about: { ...prev.about, body: event.target.value },
                        }))
                      }
                      placeholder={"I build developer tools.\n\n- 6 years with TypeScript\n- Open source maintainer"}
                      rows={6}
                      maxLength={4000}
                    />
                  </Field>
                </PanelSection>

                <PanelSection
                  title="Custom sections"
                  description="Add projects, experience, talks — anything you want."
                >
                  <div className="space-y-3">
                    {config.sections.map((section, index) => (
                      <div key={section.id} className="rounded-xl border border-border p-3">
                        <div className="flex items-center gap-2">
                          <Input
                            value={section.title}
                            onChange={(event) =>
                              setConfig((prev) => ({
                                ...prev,
                                sections: prev.sections.map((entry, position) =>
                                  position === index
                                    ? { ...entry, title: event.target.value }
                                    : entry,
                                ),
                              }))
                            }
                            placeholder="Projects"
                            className="h-8 text-xs"
                            aria-label="Section title"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setConfig((prev) => ({
                                ...prev,
                                sections: prev.sections.filter(
                                  (_, position) => position !== index,
                                ),
                              }))
                            }
                            className="grid size-8 shrink-0 place-items-center rounded-md border border-border text-muted hover:text-danger"
                            aria-label="Remove section"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                        <Textarea
                          value={section.body}
                          onChange={(event) =>
                            setConfig((prev) => ({
                              ...prev,
                              sections: prev.sections.map((entry, position) =>
                                position === index
                                  ? { ...entry, body: event.target.value }
                                  : entry,
                              ),
                            }))
                          }
                          placeholder="Markdown content…"
                          rows={3}
                          className="mt-2 text-xs"
                          aria-label="Section body"
                        />
                        <label className="mt-2 flex items-center gap-2 text-[11px] text-muted">
                          <input
                            type="checkbox"
                            checked={section.enabled}
                            onChange={(event) =>
                              setConfig((prev) => ({
                                ...prev,
                                sections: prev.sections.map((entry, position) =>
                                  position === index
                                    ? { ...entry, enabled: event.target.checked }
                                    : entry,
                                ),
                              }))
                            }
                            className="accent-[#7C5CFC]"
                          />
                          Visible
                        </label>
                      </div>
                    ))}
                    {config.sections.length < 12 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            sections: [
                              ...prev.sections,
                              {
                                id: `section-${Date.now()}`,
                                title: "Projects",
                                body: "",
                                enabled: true,
                              },
                            ],
                          }))
                        }
                      >
                        <Plus /> Add section
                      </Button>
                    )}
                  </div>
                </PanelSection>

                <PanelSection title="Custom Markdown" description="Appended at the end of the README.">
                  <div className="flex justify-end">
                    <AiGeneratorDialog
                      onGenerated={(markdown) =>
                        setConfig((prev) => ({ ...prev, customMarkdown: markdown }))
                      }
                    />
                  </div>
                  <Textarea
                    value={config.customMarkdown}
                    onChange={(event) =>
                      setConfig((prev) => ({ ...prev, customMarkdown: event.target.value }))
                    }
                    rows={10}
                    maxLength={20000}
                    className="font-mono text-xs"
                    placeholder={"## Latest posts\n\n<!-- ... -->"}
                    aria-label="Custom Markdown"
                  />
                </PanelSection>

                <PanelSection title="Footer">
                  <ToggleRow
                    label="Show footer"
                    checked={config.footer.enabled}
                    onChange={(enabled) =>
                      setConfig((prev) => ({ ...prev, footer: { ...prev.footer, enabled } }))
                    }
                  />
                  <Field label="Footer text" htmlFor="footerText">
                    <Input
                      id="footerText"
                      value={config.footer.text}
                      onChange={(event) =>
                        setConfig((prev) => ({
                          ...prev,
                          footer: { ...prev.footer, text: event.target.value },
                        }))
                      }
                      placeholder="Designed with GitSkin"
                      maxLength={200}
                    />
                  </Field>
                </PanelSection>
              </>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[10px] text-[#7A7A85]">
            <span className="flex items-center gap-1.5">
              <Layers className="size-3" /> {config.sections.length} sections ·{" "}
              {config.techStack.length} techs
            </span>
            <span>⌘S to save</span>
          </div>
        </div>

        {/* Preview */}
        <div
          className={cn(
            "min-w-0",
            mobileView === "editor" && "hidden lg:block",
          )}
        >
          <div className="lg:sticky lg:top-[84px]">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted">
                <Eye className="size-3.5" /> Live preview
              </p>
              <p className="text-[10px] text-[#7A7A85]">
                github.com/{profile.username} · README.md
              </p>
            </div>
            <div className="max-h-[calc(100vh-150px)] overflow-y-auto rounded-2xl border border-border bg-[#0D1117] p-2">
              <GithubPreview
                profile={{
                  username: profile.username,
                  name: config.identity.displayName || profile.name || profile.username,
                  avatar: profile.avatar ?? `https://avatars.githubusercontent.com/${profile.username}`,
                  bio: config.identity.bio || profile.bio || "",
                  location: config.identity.location || profile.location || "",
                  followers: stats.followers,
                  following: stats.following,
                  repos: stats.repos,
                }}
                readme={readme}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
