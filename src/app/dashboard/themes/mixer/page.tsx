import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import { requireUser } from "@/lib/session";
import { listUserThemes } from "@/lib/themes/queries";
import { BUILTIN_THEMES } from "@/lib/themes/builtin";
import { ThemeMixer, type MixerBase } from "@/components/themes/theme-mixer";

export const metadata: Metadata = { title: "Theme Mixer" };
export const dynamic = "force-dynamic";

export default async function ThemeMixerPage() {
  const user = await requireUser();
  const ownThemes = await listUserThemes(user.id);

  const bases: MixerBase[] = [
    ...ownThemes.map((theme) => ({
      source: theme.id,
      name: `${theme.name} (yours)`,
      theme: theme.theme,
    })),
    ...BUILTIN_THEMES.map((builtin) => ({
      source: `builtin:${builtin.slug}`,
      name: builtin.theme.name,
      theme: builtin.theme,
    })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <Link
            href="/dashboard/themes"
            className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" /> Theme Library
          </Link>
          <h1 className="mt-3 flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Layers className="size-5 text-accent" /> Theme Mixer
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted">
            Combine a base theme with a secondary palette, a component style, a background and a
            motion pack. Conflicts are resolved and reported, then the result can be saved as a new
            theme.
          </p>
        </div>
      </div>

      <ThemeMixer bases={bases} />
    </div>
  );
}
