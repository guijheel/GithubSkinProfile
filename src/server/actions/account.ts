"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { destroySession } from "@/lib/session";
import { fetchGithubProfile, getGithubToken } from "@/lib/github";
import type { ActionResult } from "@/server/actions/skins";

export async function syncGithubProfile(): Promise<ActionResult<{ username: string }>> {
  try {
    const user = await requireUser();
    const token = await getGithubToken(user.id);
    if (!token) return { ok: false, error: "GitHub is not connected." };

    const profile = await fetchGithubProfile(token);
    await db.user.update({
      where: { id: user.id },
      data: {
        username: profile.login,
        name: profile.name,
        avatar: profile.avatar_url,
        bio: profile.bio,
        location: profile.location,
        blog: profile.blog,
        company: profile.company,
        email: profile.email ?? user.email,
        followers: profile.followers,
        following: profile.following,
        publicRepos: profile.public_repos,
        lastSyncedAt: new Date(),
      },
    });
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");
    return { ok: true, data: { username: profile.login } };
  } catch {
    return { ok: false, error: "Could not refresh your GitHub profile." };
  }
}

/** Form-friendly wrapper: server actions used in <form> must not return data. */
export async function syncProfileForm(): Promise<void> {
  await syncGithubProfile();
}

const settingsSchema = z.object({
  autoSync: z.boolean(),
});

export async function updateSettings(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = settingsSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Invalid settings." };
    await db.user.update({ where: { id: user.id }, data: { autoSync: parsed.data.autoSync } });
    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not save your settings." };
  }
}

export async function disconnectGithub(): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await db.gitHubConnection.deleteMany({ where: { userId: user.id } });
    await destroySession();
    revalidatePath("/dashboard");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not disconnect your GitHub account." };
  }
}

export async function logout() {
  await destroySession();
  redirect("/");
}
