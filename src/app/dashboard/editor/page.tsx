import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getActiveSkin } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function EditorIndexPage() {
  const user = await requireUser();
  const activeSkin = await getActiveSkin(user.id);
  if (activeSkin) redirect(`/dashboard/editor/${activeSkin.id}`);
  redirect("/dashboard/skins");
}
