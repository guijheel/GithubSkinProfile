import type { Metadata } from "next";
import { requireUser } from "@/lib/session";
import { listUserThemes } from "@/lib/themes/queries";
import { BUILTIN_THEMES, getBuiltinTheme } from "@/lib/themes/builtin";
import { defaultThemeDocument, type ThemeDocument } from "@/lib/themes/schema";
import { ThemeBuilder } from "@/components/themes/theme-builder";

export const metadata: Metadata = { title: "New theme" };
export const dynamic = "force-dynamic";

export default async function NewThemePage({
  searchParams,
}: {
  searchParams: Promise<{ starter?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const starterSlug = params.starter;
  const builtin = starterSlug ? getBuiltinTheme(starterSlug) : undefined;
  const userThemes = await listUserThemes(user.id);

  const initial: ThemeDocument = builtin
    ? {
        ...(JSON.parse(JSON.stringify(builtin.theme)) as ThemeDocument),
        id: undefined,
        name: `${builtin.theme.name} Custom`,
        author: user.name ?? user.username,
        version: "1.0.0",
      }
    : {
        ...defaultThemeDocument,
        name: "Untitled theme",
        author: user.name ?? user.username,
        description: "",
      };

  const compareOptions = [
    ...BUILTIN_THEMES.map((entry) => ({
      source: `builtin:${entry.slug}`,
      name: entry.theme.name,
      theme: entry.theme,
    })),
    ...userThemes.map((theme) => ({
      source: theme.id,
      name: theme.name,
      theme: theme.theme,
    })),
  ];

  return (
    <ThemeBuilder
      initialDocument={initial}
      themeId={null}
      versions={[]}
      compareOptions={compareOptions}
      activeSkinId={null}
      starterSource={builtin ? `builtin:${builtin.slug}` : "builder"}
    />
  );
}
