"use client";

import { useEffect, useState } from "react";
import {
  ChevronDown,
  Copy,
  Download,
  Eye,
  EyeOff,
  GripVertical,
  History,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  BLOCK_KINDS,
  addBlock,
  blockKindLabel,
  blockLabel,
  createBlock,
  duplicateBlock,
  effectiveLayout,
  isLinkedBlock,
  moveBlock,
  removeBlock,
  setBlockEnabled,
} from "@/lib/skin/layout";
import type { ProfileBlock, ProfileBlockKind, SkinConfig } from "@/lib/skin/schema";
import {
  listSkinSnapshots,
  restoreSkinSnapshot,
  saveSkinSnapshot,
} from "@/server/actions/skins";

type Snapshot = { id: string; version: number; message: string | null; createdAt: string };

type Repo = { name: string; description?: string };

const KIND_OPTIONS = BLOCK_KINDS.map((kind) => ({ kind, label: blockKindLabel(kind) }));

function fieldClass(extra = "") {
  return cn("input-base h-9 text-xs", extra);
}

/**
 * Drag & drop profile builder. The layout is the single source of truth: each
 * block owns its content and the theme only supplies colours.
 */
export function ProfileBuilder({
  skinId,
  config,
  onChange,
  readme,
  repositories,
}: {
  skinId: string;
  config: SkinConfig;
  onChange: (next: SkinConfig) => void;
  readme: string;
  repositories: Repo[];
}) {
  const layout = effectiveLayout(config);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [newKind, setNewKind] = useState<ProfileBlockKind>("text");
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [snapshotMessage, setSnapshotMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const commit = (next: ProfileBlock[]) =>
    onChange({ ...config, version: 2, layout: next });

  const update = (id: string, patch: Partial<ProfileBlock>) =>
    commit(
      layout.map((block) =>
        block.id === id ? ({ ...block, ...patch } as ProfileBlock) : block,
      ),
    );

  useEffect(() => {
    if (expanded === "history") void refreshSnapshots();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loading the history once when the panel opens is enough.
  }, [expanded]);

  async function refreshSnapshots() {
    const response = await listSkinSnapshots(skinId);
    if (response.ok) setSnapshots(response.data ?? []);
  }

  async function saveSnapshot() {
    setBusy(true);
    const response = await saveSkinSnapshot({ id: skinId, message: snapshotMessage });
    setBusy(false);
    if (!response.ok) {
      toast.error(response.error);
      return;
    }
    setSnapshotMessage("");
    toast.success(`Version ${response.data?.version ?? ""} saved`);
    await refreshSnapshots();
  }

  async function restore(snapshot: Snapshot) {
    if (!window.confirm(`Restore version ${snapshot.version}? Unsaved changes are replaced.`)) {
      return;
    }
    setBusy(true);
    const response = await restoreSkinSnapshot(snapshot.id);
    setBusy(false);
    if (!response.ok || !response.data) {
      toast.error(response.ok ? "Nothing to restore." : response.error);
      return;
    }
    onChange(response.data.config);
    toast.success(`Restored version ${snapshot.version}`);
  }

  function exportMarkdown() {
    const blob = new Blob([readme], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(config.identity.displayName || config.identity.headline || "profile")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "profile"}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">Profile sections</h3>
          <p className="text-[11px] text-muted">
            Drag to reorder · hide, duplicate · content stays when you change the theme.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={exportMarkdown}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-[11px] text-muted hover:text-foreground"
          >
            <Download className="size-3.5" /> Export .md
          </button>
          <button
            type="button"
            onClick={() => setExpanded(expanded === "history" ? null : "history")}
            aria-expanded={expanded === "history"}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-[11px] text-muted hover:text-foreground"
          >
            <History className="size-3.5" /> History
          </button>
        </div>
      </div>

      <ol className="mt-4 space-y-2">
        {layout.map((block, index) => (
          <li
            key={block.id}
            draggable
            onDragStart={() => setDragIndex(index)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (dragIndex === null) return;
              commit(moveBlock(layout, dragIndex, index));
              setDragIndex(null);
            }}
            onDragEnd={() => setDragIndex(null)}
            className={cn(
              "rounded-lg border border-border bg-black/20",
              !block.enabled && "opacity-50",
              dragIndex === index && "border-accent",
            )}
          >
            <div className="flex items-center gap-1.5 px-2 py-1.5">
              <GripVertical className="size-4 cursor-grab text-[#52525B]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setExpanded(expanded === block.id ? null : block.id)}
                aria-expanded={expanded === block.id}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-start text-xs text-foreground"
              >
                <ChevronDown
                  className={cn("size-3.5 text-muted transition", expanded === block.id && "rotate-180")}
                />
                <span className="truncate">{blockLabel(block)}</span>
                <span className="shrink-0 text-[10px] text-[#52525B]">{block.kind}</span>
              </button>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => commit(setBlockEnabled(layout, block.id, !block.enabled))}
                  aria-label={block.enabled ? "Hide block" : "Show block"}
                  title={block.enabled ? "Hide" : "Show"}
                  className="grid size-7 place-items-center rounded text-muted hover:text-foreground"
                >
                  {block.enabled ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => commit(duplicateBlock(layout, block.id))}
                  aria-label="Duplicate block"
                  title="Duplicate"
                  className="grid size-7 place-items-center rounded text-muted hover:text-foreground"
                >
                  <Copy className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => commit(removeBlock(layout, block.id))}
                  aria-label="Remove block"
                  title="Remove"
                  className="grid size-7 place-items-center rounded text-muted hover:text-danger"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>

            {/* Keyboard alternative to drag & drop. */}
            <div className="flex items-center gap-1 px-2 pb-1.5">
              <button
                type="button"
                onClick={() => commit(moveBlock(layout, index, index - 1))}
                disabled={index === 0}
                aria-label="Move block up"
                className="rounded border border-border px-1.5 text-[10px] text-muted disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => commit(moveBlock(layout, index, index + 1))}
                disabled={index === layout.length - 1}
                aria-label="Move block down"
                className="rounded border border-border px-1.5 text-[10px] text-muted disabled:opacity-30"
              >
                ↓
              </button>
            </div>

            {expanded === block.id ? (
              <div className="border-t border-border p-3">
                <BlockFields
                  block={block}
                  config={config}
                  repositories={repositories}
                  onPatch={(patch) => update(block.id, patch)}
                  onMarkdown={(value) => {
                    onChange({ ...config, customMarkdown: value });
                    update(block.id, { body: value } as Partial<ProfileBlock>);
                  }}
                />
              </div>
            ) : null}
          </li>
        ))}
      </ol>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select
          value={newKind}
          onChange={(event) => setNewKind(event.target.value as ProfileBlockKind)}
          aria-label="Block type"
          className={fieldClass("max-w-[220px] cursor-pointer")}
        >
          {KIND_OPTIONS.map((option) => (
            <option key={option.kind} value={option.kind}>
              {option.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            const block = createBlock(newKind, layout);
            commit(addBlock(layout, block));
            setExpanded(block.id);
          }}
          disabled={layout.length >= 30}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs text-muted hover:text-foreground disabled:opacity-40"
        >
          <Plus className="size-3.5" /> Add block
        </button>
      </div>

      {expanded === "history" ? (
        <div className="mt-3 rounded-lg border border-border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={snapshotMessage}
              onChange={(event) => setSnapshotMessage(event.target.value)}
              maxLength={120}
              placeholder="Version note (optional)"
              aria-label="Version note"
              className={fieldClass("flex-1")}
            />
            <button
              type="button"
              onClick={saveSnapshot}
              disabled={busy}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-white disabled:opacity-50"
            >
              {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
              Save version
            </button>
          </div>
          <ul className="mt-3 space-y-1.5">
            {snapshots.length === 0 ? (
              <li className="text-[11px] text-muted">No saved version yet.</li>
            ) : (
              snapshots.map((snapshot) => (
                <li
                  key={snapshot.id}
                  className="flex items-center justify-between gap-2 rounded border border-border px-2 py-1.5 text-[11px]"
                >
                  <span className="min-w-0 truncate">
                    <strong>v{snapshot.version}</strong> ·{" "}
                    {snapshot.message || new Date(snapshot.createdAt).toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => restore(snapshot)}
                    disabled={busy}
                    className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-muted hover:text-foreground disabled:opacity-40"
                  >
                    <RotateCcw className="size-3" /> Restore
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function BlockFields({
  block,
  config,
  repositories,
  onPatch,
  onMarkdown,
}: {
  block: ProfileBlock;
  config: SkinConfig;
  repositories: Repo[];
  onPatch: (patch: Partial<ProfileBlock>) => void;
  onMarkdown: (value: string) => void;
}) {
  const [dragSkill, setDragSkill] = useState<number | null>(null);

  switch (block.kind) {
    case "text":
      return (
        <div className="space-y-2">
          <input
            value={block.title}
            onChange={(event) => onPatch({ title: event.target.value } as Partial<ProfileBlock>)}
            placeholder="Section title"
            aria-label="Section title"
            className={fieldClass()}
          />
          <textarea
            value={block.body}
            onChange={(event) => onPatch({ body: event.target.value } as Partial<ProfileBlock>)}
            rows={4}
            maxLength={5000}
            placeholder="Markdown content…"
            aria-label="Section body"
            className="input-base w-full text-xs"
          />
        </div>
      );

    case "markdown":
      return (
        <textarea
          value={block.body}
          onChange={(event) => onMarkdown(event.target.value)}
          rows={8}
          maxLength={20000}
          placeholder={"## Latest posts\n\n<!-- ... -->"}
          aria-label="Markdown block"
          className="input-base w-full font-mono text-xs"
        />
      );

    case "skills":
      return (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={block.title}
              onChange={(event) => onPatch({ title: event.target.value } as Partial<ProfileBlock>)}
              aria-label="Skills title"
              className={fieldClass("flex-1")}
            />
            <select
              value={block.mode}
              onChange={(event) =>
                onPatch({ mode: event.target.value as "badges" | "tags" } as Partial<ProfileBlock>)
              }
              aria-label="Skills display"
              className={fieldClass("w-28 cursor-pointer")}
            >
              <option value="tags">Tags</option>
              <option value="badges">Badges 1–5</option>
            </select>
          </div>
          {block.items.map((item, index) => (
            <div
              key={`${block.id}-${item.name}-${index}`}
              draggable
              onDragStart={() => setDragSkill(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (dragSkill === null || dragSkill === index) return;
                const next = [...block.items];
                const [moved] = next.splice(dragSkill, 1);
                if (moved) next.splice(index, 0, moved);
                onPatch({ items: next } as Partial<ProfileBlock>);
                setDragSkill(null);
              }}
              className="flex items-center gap-2"
            >
              <input
                value={item.name}
                onChange={(event) =>
                  onPatch({
                    items: block.items.map((entry, position) =>
                      position === index ? { ...entry, name: event.target.value } : entry,
                    ),
                  } as Partial<ProfileBlock>)
                }
                placeholder="TypeScript"
                aria-label="Skill name"
                className={fieldClass("flex-1")}
              />
              <input
                type="range"
                min={1}
                max={5}
                value={item.level}
                onChange={(event) =>
                  onPatch({
                    items: block.items.map((entry, position) =>
                      position === index
                        ? { ...entry, level: Number(event.target.value) }
                        : entry,
                    ),
                  } as Partial<ProfileBlock>)
                }
                aria-label={`${item.name || "Skill"} level`}
                className="w-20 accent-[#7C5CFC]"
              />
              <span className="w-6 text-[11px] text-muted">{item.level}/5</span>
              <button
                type="button"
                onClick={() =>
                  onPatch({
                    items: block.items.filter((_, position) => position !== index),
                  } as Partial<ProfileBlock>)
                }
                aria-label="Remove skill"
                className="text-muted hover:text-danger"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
          {block.items.length < 20 ? (
            <button
              type="button"
              onClick={() =>
                onPatch({
                  items: [...block.items, { name: "", level: 3 }],
                } as Partial<ProfileBlock>)
              }
              className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-foreground"
            >
              <Plus className="size-3" /> Add skill
            </button>
          ) : null}
        </div>
      );

    case "repos":
      return (
        <div className="space-y-1.5">
          <p className="text-[11px] text-muted">Pinned cards, max 6. {block.repos.length}/6 selected.</p>
          {repositories.length === 0 ? (
            <p className="text-[11px] text-muted">No repository available (connect GitHub first).</p>
          ) : (
            repositories.slice(0, 60).map((repo) => {
              const checked = block.repos.includes(repo.name);
              return (
                <label key={repo.name} className="flex items-center gap-2 text-[11px]">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!checked && block.repos.length >= 6}
                    onChange={() =>
                      onPatch({
                        repos: checked
                          ? block.repos.filter((name) => name !== repo.name)
                          : [...block.repos, repo.name],
                      } as Partial<ProfileBlock>)
                    }
                    className="accent-[#7C5CFC]"
                  />
                  <span className="truncate">{repo.name}</span>
                </label>
              );
            })
          )}
        </div>
      );

    case "badges":
      return (
        <div className="space-y-2">
          {block.items.map((item, index) => (
            <div key={`${block.id}-${index}`} className="flex items-center gap-1.5">
              <input
                value={item.label}
                onChange={(event) =>
                  onPatch({
                    items: block.items.map((entry, position) =>
                      position === index ? { ...entry, label: event.target.value } : entry,
                    ),
                  } as Partial<ProfileBlock>)
                }
                placeholder="build"
                aria-label="Badge label"
                className={fieldClass("flex-1")}
              />
              <input
                value={item.message}
                onChange={(event) =>
                  onPatch({
                    items: block.items.map((entry, position) =>
                      position === index ? { ...entry, message: event.target.value } : entry,
                    ),
                  } as Partial<ProfileBlock>)
                }
                placeholder="passing"
                aria-label="Badge message"
                className={fieldClass("flex-1")}
              />
              <input
                value={item.color}
                onChange={(event) =>
                  onPatch({
                    items: block.items.map((entry, position) =>
                      position === index ? { ...entry, color: event.target.value } : entry,
                    ),
                  } as Partial<ProfileBlock>)
                }
                placeholder="22C55E"
                aria-label="Badge color"
                className={fieldClass("w-20")}
              />
              <button
                type="button"
                onClick={() =>
                  onPatch({
                    items: block.items.filter((_, position) => position !== index),
                  } as Partial<ProfileBlock>)
                }
                aria-label="Remove badge"
                className="text-muted hover:text-danger"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
          {block.items.length < 10 ? (
            <button
              type="button"
              onClick={() =>
                onPatch({
                  items: [...block.items, { label: "", message: "", color: "7C5CFC" }],
                } as Partial<ProfileBlock>)
              }
              className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-foreground"
            >
              <Plus className="size-3" /> Add badge
            </button>
          ) : null}
        </div>
      );

    case "banner":
      return (
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            value={block.url}
            onChange={(event) => onPatch({ url: event.target.value } as Partial<ProfileBlock>)}
            placeholder="https://…/banner.png"
            aria-label="Banner URL"
            className={fieldClass("sm:col-span-2")}
          />
          <input
            value={block.alt}
            onChange={(event) => onPatch({ alt: event.target.value } as Partial<ProfileBlock>)}
            placeholder="Banner alt text"
            aria-label="Banner alt text"
            className={fieldClass()}
          />
          <label className="flex items-center gap-2 text-[11px] text-muted">
            Height
            <input
              type="number"
              min={40}
              max={300}
              value={block.height}
              onChange={(event) =>
                onPatch({ height: Number(event.target.value) } as Partial<ProfileBlock>)
              }
              className={fieldClass("w-20")}
            />
          </label>
          <p className="text-[10px] text-muted sm:col-span-2">https only, no credentials.</p>
        </div>
      );

    case "grid":
      return (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={block.title}
              onChange={(event) => onPatch({ title: event.target.value } as Partial<ProfileBlock>)}
              aria-label="Grid title"
              className={fieldClass("flex-1")}
            />
            <select
              value={block.columns}
              onChange={(event) =>
                onPatch({ columns: Number(event.target.value) as 2 | 3 } as Partial<ProfileBlock>)
              }
              aria-label="Grid columns"
              className={fieldClass("w-24 cursor-pointer")}
            >
              <option value={2}>2 columns</option>
              <option value={3}>3 columns</option>
            </select>
          </div>
          {block.tiles.map((tile, index) => (
            <div key={`${block.id}-tile-${index}`} className="grid gap-1.5 sm:grid-cols-2">
              <input
                value={tile.image}
                onChange={(event) =>
                  onPatch({
                    tiles: block.tiles.map((entry, position) =>
                      position === index ? { ...entry, image: event.target.value } : entry,
                    ),
                  } as Partial<ProfileBlock>)
                }
                placeholder="https://…/card.png"
                aria-label="Tile image URL"
                className={fieldClass("sm:col-span-2")}
              />
              <input
                value={tile.title}
                onChange={(event) =>
                  onPatch({
                    tiles: block.tiles.map((entry, position) =>
                      position === index ? { ...entry, title: event.target.value } : entry,
                    ),
                  } as Partial<ProfileBlock>)
                }
                placeholder="Card title"
                aria-label="Tile title"
                className={fieldClass()}
              />
              <div className="flex items-center gap-1.5">
                <input
                  value={tile.href}
                  onChange={(event) =>
                    onPatch({
                      tiles: block.tiles.map((entry, position) =>
                        position === index ? { ...entry, href: event.target.value } : entry,
                      ),
                    } as Partial<ProfileBlock>)
                  }
                  placeholder="https://…"
                  aria-label="Tile link"
                  className={fieldClass("flex-1")}
                />
                <button
                  type="button"
                  onClick={() =>
                    onPatch({
                      tiles: block.tiles.filter((_, position) => position !== index),
                    } as Partial<ProfileBlock>)
                  }
                  aria-label="Remove tile"
                  className="text-muted hover:text-danger"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
          {block.tiles.length < 6 ? (
            <button
              type="button"
              onClick={() =>
                onPatch({
                  tiles: [...block.tiles, { image: "", title: "", href: "" }],
                } as Partial<ProfileBlock>)
              }
              className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-foreground"
            >
              <Plus className="size-3" /> Add tile
            </button>
          ) : null}
          <p className="text-[10px] text-muted">
            Rendered as a GitHub-compatible table (2 or 3 columns).
          </p>
        </div>
      );

    case "divider":
      return (
        <label className="flex items-center gap-2 text-[11px] text-muted">
          Style
          <select
            value={block.variant}
            onChange={(event) =>
              onPatch({ variant: event.target.value as "line" | "dots" | "gradient" | "animated" } as Partial<ProfileBlock>)
            }
            className={fieldClass("max-w-[160px] cursor-pointer")}
          >
            <option value="gradient">Gradient</option>
            <option value="line">Line</option>
            <option value="dots">Dots</option>
            <option value="animated">Animated</option>
          </select>
        </label>
      );

    default:
      return (
        <p className="text-[11px] text-muted">
          {isLinkedBlock(block)
            ? "This block is filled from the Identity, Theme or Widgets tab — its content is kept as-is."
            : "No options for this block."}
          {block.kind === "about" ? ` About title: “${config.about.title}”.` : ""}
        </p>
      );
  }
}
