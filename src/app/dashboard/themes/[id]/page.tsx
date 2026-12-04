import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getActiveSkin } from "@/lib/queries";
import { getThemeForUser, getThemeVersions, listUserThemes } from "@/lib/themes/queries";
import { BUILTIN_THEMES } from "@/lib/themes/builtin";
import { ThemeBuilder } from "@/components/themes/theme-builder";

export const metadata: Metadata = { title: "Theme Builder" };
export const dynamic = "force-dynamic";

export default async function EditThemePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const theme = await getThemeForUser(user.id, id);
  if (!theme) notFound();

  const [versions, userThemes, activeSkin] = await Promise.all([
    getThemeVersions(user.id, theme.id),
    listUserThemes(user.id),
    getActiveSkin(user.id),
  ]);

  const compareOptions = [
    ...BUILTIN_THEMES.map((entry) => ({
      source: `builtin:${entry.slug}`,
      name: entry.theme.name,
      theme: entry.theme,
    })),
    ...userThemes
      .filter((entry) => entry.id !== theme.id)
      .map((entry) => ({
        source: entry.id,
        name: entry.name,
        theme: entry.theme,
      })),
  ];

  return (
    <ThemeBuilder
      initialDocument={theme.theme}
      themeId={theme.id}
      versions={versions.map((version) => ({
        id: version.id,
        version: version.version,
        message: version.message,
        createdAt: version.createdAt.toISOString(),
      }))}
      compareOptions={compareOptions}
      activeSkinId={activeSkin?.id ?? null}
    />
  );
}
