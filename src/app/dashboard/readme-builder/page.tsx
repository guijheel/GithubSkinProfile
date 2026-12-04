import type { Metadata } from "next";
import { listSkins } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { ReadmeBuilder } from "@/components/editor/readme-builder";

export const metadata: Metadata = { title: "README Builder" };
export const dynamic = "force-dynamic";

export default async function ReadmeBuilderPage({
  searchParams,
}: {
  searchParams: Promise<{ skin?: string }>;
}) {
  const user = await requireUser();
  const skins = await listSkins(user.id);
  const { skin } = await searchParams;

  return (
    <ReadmeBuilder
      skins={skins.map((entry) => ({
        id: entry.id,
        name: entry.name,
        description: entry.description,
        config: entry.config,
        isActive: entry.isActive,
      }))}
      initialSkinId={skin ?? skins.find((entry) => entry.isActive)?.id ?? skins[0]?.id ?? null}
      profile={{
        username: user.username,
        name: user.name,
        avatar: user.avatar,
        bio: user.bio,
        location: user.location,
        blog: user.blog,
        email: user.email,
      }}
    />
  );
}
