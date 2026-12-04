import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ScanLine } from "lucide-react";
import { requireUser } from "@/lib/session";
import { db } from "@/lib/db";
import { getGithubToken } from "@/lib/github";
import { ProjectHealthDashboard } from "@/components/health/project-health";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Project Health" };
export const dynamic = "force-dynamic";

export default async function ProjectHealthPage() {
  const user = await requireUser();
  const [connection, token] = await Promise.all([
    db.gitHubConnection.findUnique({ where: { userId: user.id } }),
    getGithubToken(user.id),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-accent">
            <Activity className="size-3.5" /> Developer Tools
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Project Health</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted">
            Scan a repository for exposed secrets, vulnerable dependencies, quality, performance,
            accessibility, SEO and repository hygiene. Every score comes from an executed check; skipped
            checks are listed with the reason.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary">
            <Link href="/docs#project-health">
              <ScanLine /> How scanning works
            </Link>
          </Button>
        </div>
      </div>

      <ProjectHealthDashboard connected={Boolean(connection && token)} />
    </div>
  );
}
