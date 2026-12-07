"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Dices, Loader2, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { ThemePreview } from "@/components/themes/theme-preview";
import { Button } from "@/components/ui/button";
import {
  MIX_BACKGROUNDS,
  MIX_COMPONENT_STYLES,
  MIX_MOTION_PACKS,
  MIX_PALETTES,
  mixTheme,
  randomMixIds,
} from "@/lib/themes/mixer";
import type { ThemeDocument } from "@/lib/themes/schema";
import { createTheme } from "@/server/actions/themes";
import { cn } from "@/lib/utils";

export type MixerBase = {
  source: string;
  name: string;
  theme: ThemeDocument;
};

export function ThemeMixer({ bases }: { bases: MixerBase[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [baseSource, setBaseSource] = useState(bases[0]?.source ?? "");
  const [paletteId, setPaletteId] = useState("cyber");
  const [styleId, setStyleId] = useState("glass");
  const [backgroundId, setBackgroundId] = useState("aurora");
  const [motionId, setMotionId] = useState<"subtle" | "smooth" | "dynamic" | "cinematic" | "extreme" | "none">(
    "cinematic",
  );

  const base = bases.find((entry) => entry.source === baseSource) ?? bases[0];

  const result = useMemo(() => {
    if (!base) return null;
    return mixTheme({
      base: base.theme,
      paletteId,
      styleId,
      backgroundId: backgroundId as (typeof MIX_BACKGROUNDS)[number]["id"],
      motionId,
    });
  }, [base, paletteId, styleId, backgroundId, motionId]);

  if (!base || !result) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted">
        No theme is available to mix yet.
      </div>
    );
  }

  const mixed = result;

  function surprise() {
    const ids = randomMixIds();
    setPaletteId(ids.paletteId);
    setStyleId(ids.styleId);
    setBackgroundId(ids.backgroundId);
    setMotionId(ids.motionId);
  }

  function save() {
    startTransition(async () => {
      const response = await createTheme({ document: mixed.theme, source: "mixer" });
      if (!response.ok || !response.data) {
        toast.error(response.ok ? "The theme could not be saved." : response.error);
        return;
      }
      toast.success("Mix saved to your library");
      router.push(`/dashboard/themes/${response.data.id}`);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <div className="space-y-5 rounded-2xl border border-border bg-card p-4">
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Base theme</h2>
          <p className="mt-1 text-[11px] text-muted">
            Composition and typography come from here. Palette, components, background and motion
            are layered on top.
          </p>
          <select
            value={baseSource}
            onChange={(event) => setBaseSource(event.target.value)}
            className="input-base mt-3 h-10 w-full cursor-pointer"
            aria-label="Base theme"
          >
            {bases.map((entry) => (
              <option key={entry.source} value={entry.source}>
                {entry.name}
              </option>
            ))}
          </select>
        </section>

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Secondary palette</h2>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {MIX_PALETTES.map((palette) => (
              <button
                key={palette.id}
                type="button"
                onClick={() => setPaletteId(palette.id)}
                aria-pressed={paletteId === palette.id}
                className={cn(
                  "rounded-lg border p-2 text-left transition",
                  paletteId === palette.id
                    ? "border-accent/60 bg-accent/10"
                    : "border-border hover:border-[#3F3F46]",
                )}
              >
                <span className="flex gap-1">
                  {[palette.colors.background, palette.colors.primary, palette.colors.secondary, palette.colors.accent].map(
                    (color, swatchIndex) => (
                      <span
                        key={`${color}-${swatchIndex}`}
                        className="size-3 rounded-full border border-white/10"
                        style={{ background: color }}
                      />
                    ),
                  )}
                </span>
                <span className="mt-1.5 block text-[11px] font-medium">{palette.label}</span>
                <span className="block text-[10px] text-muted">{palette.description}</span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Component style</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {MIX_COMPONENT_STYLES.map((style) => (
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
        </section>

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Background</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {MIX_BACKGROUNDS.map((background) => (
              <button
                key={background.id}
                type="button"
                onClick={() => setBackgroundId(background.id)}
                aria-pressed={backgroundId === background.id}
                title={background.description}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] transition",
                  backgroundId === background.id
                    ? "border-accent/60 bg-accent/15 text-foreground"
                    : "border-border text-muted hover:text-foreground",
                )}
              >
                {background.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Motion pack</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {MIX_MOTION_PACKS.map((motion) => (
              <button
                key={motion.id}
                type="button"
                onClick={() => setMotionId(motion.id)}
                aria-pressed={motionId === motion.id}
                title={motion.description}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] transition",
                  motionId === motion.id
                    ? "border-accent/60 bg-accent/15 text-foreground"
                    : "border-border text-muted hover:text-foreground",
                )}
              >
                {motion.label}
              </button>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={surprise}>
            <Dices /> Surprise me
          </Button>
          <Button type="button" size="sm" onClick={save} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : <Save />} Save as theme
          </Button>
        </div>

        {result.notes.length > 0 ? (
          <ul className="space-y-1 rounded-lg border border-border bg-white/[0.02] p-3 text-[11px] text-muted">
            {result.notes.map((note) => (
              <li key={note} className="flex gap-1.5">
                <Sparkles className="mt-0.5 size-3 shrink-0 text-accent" />
                {note}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="min-w-0">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[11px] uppercase tracking-wider text-muted">Live preview</p>
          <p className="truncate text-xs font-medium">{result.theme.name}</p>
        </div>
        <ThemePreview theme={result.theme} />
      </div>
    </div>
  );
}
