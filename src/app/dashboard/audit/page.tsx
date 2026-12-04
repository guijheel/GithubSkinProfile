import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Github } from "@/components/icons/github-icon";
import { requireUser } from "@/lib/session";
import { db } from "@/lib/db";
import { getGithubToken } from "@/lib/github";
import { ProfileAuditDashboard, type SnapshotSummary } from "@/components/audit/profile-audit";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Profile Audit" };
export const dynamic = "force-dynamic";

export default async function ProfileAuditPage() {
  const user = await requireUser();
  const [connection, token, snapshots] = await Promise.all([
    db.gitHubConnection.findUnique({ where: { userId: user.id } }),
    getGithubToken(user.id),
    db.profileSnapshot.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const rows: SnapshotSummary[] = snapshots.map((snapshot) => ({
    id: snapshot.id,
    kind: snapshot.kind,
    createdAt: snapshot.createdAt.toISOString(),
    restoredAt: snapshot.restoredAt?.toISOString() ?? null,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-accent">
            <ShieldCheck className="size-3.5" /> GitHub Profile Audit
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Audit &amp; personalization</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted">
            Analyse your profile, repositories and README, get a scored diagnosis, review a proposed
            bio and a generated README, then apply only what you confirm.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary">
            <Link href="/dashboard/readme-builder">README Builder</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href={`https://github.com/${user.username}`} target="_blank" rel="noreferrer">
              <Github /> View profile
            </Link>
          </Button>
        </div>
      </div>

      <ProfileAuditDashboard
        username={user.username}
        connected={Boolean(connection && token)}
        scopes={connection?.scopes ?? null}
        initialSnapshots={rows}
      />
    </div>
  );
}
