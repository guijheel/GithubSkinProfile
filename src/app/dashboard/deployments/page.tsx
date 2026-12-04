import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, GitCommitHorizontal, History, Rocket } from "lucide-react";
import { db } from "@/lib/db";
import { getDeployments } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { VersionRow } from "@/components/dashboard/version-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Deployments" };
export const dynamic = "force-dynamic";

export default async function DeploymentsPage() {
  const user = await requireUser();
  const [deployments, versions] = await Promise.all([
    getDeployments(user.id, 40),
    db.skinVersion.findMany({
      where: { userId: user.id },
      include: { skin: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
  ]);

  const successful = deployments.filter((deployment) => deployment.status === "success");

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-accent">History</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Deployments</h1>
          <p className="mt-1.5 text-sm text-muted">
            Every publish is recorded, and the README it replaced is kept as a restorable snapshot.
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="success">{successful.length} successful</Badge>
          <Badge>{deployments.length} total</Badge>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Rocket className="size-4 text-accent" /> Publish log
            </CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {deployments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border px-4 py-12 text-center">
                <GitCommitHorizontal className="mx-auto size-6 text-muted" />
                <p className="mt-3 text-sm font-medium">No deployment yet</p>
                <p className="mt-1 text-xs text-muted">
                  Apply a skin from the editor to publish your README.
                </p>
              </div>
            ) : (
              <div className="-mx-2 overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wider text-muted">
                      <th className="px-2 pb-2 font-medium">Skin</th>
                      <th className="px-2 pb-2 font-medium">Repository</th>
                      <th className="px-2 pb-2 font-medium">Commit</th>
                      <th className="px-2 pb-2 font-medium">Status</th>
                      <th className="px-2 pb-2 font-medium">When</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {deployments.map((deployment) => (
                      <tr key={deployment.id}>
                        <td className="px-2 py-3">
                          <p className="font-medium">{deployment.skin?.name ?? "Deleted skin"}</p>
                          {deployment.error ? (
                            <p className="mt-0.5 max-w-[220px] truncate text-[10px] text-danger">
                              {deployment.error}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-2 py-3 font-mono text-[11px] text-muted">
                          {deployment.repository}
                        </td>
                        <td className="px-2 py-3">
                          {deployment.commitSha ? (
                            <a
                              href={`https://github.com/${deployment.repository}/commit/${deployment.commitSha}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-[11px] text-accent hover:underline"
                            >
                              {deployment.commitSha.slice(0, 7)} <ExternalLink className="size-2.5" />
                            </a>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="px-2 py-3">
                          <Badge
                            variant={deployment.status === "success" ? "success" : "danger"}
                          >
                            {deployment.status}
                          </Badge>
                        </td>
                        <td className="px-2 py-3 text-muted">
                          <span title={formatDate(deployment.deployedAt ?? deployment.createdAt)}>
                            {timeAgo(deployment.deployedAt ?? deployment.createdAt)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="size-4 text-accent" /> Version history
            </CardTitle>
            <p className="text-xs text-muted">
              Previous README contents, captured before every deployment.
            </p>
          </CardHeader>
          <CardContent>
            {versions.length === 0 ? (
              <p className="text-sm text-muted">
                Snapshots appear after your first deployment.
              </p>
            ) : (
              <ul className="max-h-[560px] divide-y divide-border overflow-y-auto pr-1">
                {versions.map((version) => (
                  <VersionRow
                    key={version.id}
                    id={version.id}
                    skinId={version.skinId}
                    skinName={version.skin.name}
                    version={version.version}
                    createdAt={version.createdAt.toISOString()}
                    message={version.message}
                    content={version.content}
                  />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
