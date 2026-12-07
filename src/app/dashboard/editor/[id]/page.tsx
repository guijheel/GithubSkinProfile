import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSkin } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { SkinEditor } from "@/components/editor/skin-editor";
import { listAuditableRepositories } from "@/server/actions/health";

export const metadata: Metadata = { title: "Skin Editor" };
export const dynamic = "force-dynamic";

export default async function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const skin = await getSkin(user.id, id);
  if (!skin) notFound();

  // Repository picker for the "Repositories" block. A failed GitHub call must
  // not block the editor: the block then shows an empty state.
  const repoList = await listAuditableRepositories();
  const repositories = repoList.ok ? (repoList.data ?? []).map((repo) => ({ name: repo.name })) : [];

  return (
    <div className="space-y-5">
      <SkinEditor
        skin={{
          id: skin.id,
          name: skin.name,
          description: skin.description,
          config: skin.config,
          isActive: skin.isActive,
          isPublic: skin.isPublic,
          slug: skin.slug,
        }}
        profile={{
          username: user.username,
          name: user.name,
          avatar: user.avatar,
          bio: user.bio,
          location: user.location,
          blog: user.blog,
          email: user.email,
        }}
        stats={{
          followers: user.followers,
          following: user.following,
          repos: user.publicRepos,
        }}
        autoSync={user.autoSync}
        repositories={repositories}
      />
    </div>
  );
}
