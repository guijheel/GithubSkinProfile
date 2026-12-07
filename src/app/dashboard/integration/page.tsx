import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileCode2,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getGithubToken, inspectProfileRepository } from "@/lib/github";
import { syncProfileForm } from "@/server/actions/account";
import { Github } from "@/components/icons/github-icon";
import { DisconnectButton } from "@/components/dashboard/disconnect-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "GitHub Integration" };
export const dynamic = "force-dynamic";

export default async function IntegrationPage() {
  const user = await requireUser();
  const connection = await db.gitHubConnection.findUnique({ where: { userId: user.id } });
  const token = await getGithubToken(user.id);

  let repositoryStatus: {
    exists: boolean;
    readmeExists: boolean;
    url: string;
    error?: string;
  } | null = null;

  if (token) {
    try {
      const remote = await inspectProfileRepository(user.username, token);
      repositoryStatus = {
        exists: remote.repoExists,
        readmeExists: remote.exists,
        url: remote.repoUrl,
      };
    } catch (error) {
      repositoryStatus = {
        exists: false,
        readmeExists: false,
        url: `https://github.com/${user.username}/${user.username}`,
        error: error instanceof Error ? error.message : "Could not reach GitHub.",
      };
    }
  }

  const scopes = connection?.scopes.split(/\s+/).filter(Boolean) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-accent">Connection</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">GitHub Integration</h1>
        <p className="mt-1.5 text-sm text-muted">
          Manage the OAuth connection used to publish your README.
        </p>
      </div>

      {!connection || !token ? (
        <Card className="border-[#F59E0B]/30 bg-[#F59E0B]/[0.04]">
          <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-3">
              <AlertTriangle className="mt-0.5 size-5 text-[#FBBF24]" />
              <div>
                <p className="text-sm font-medium">GitHub is not connected</p>
                <p className="mt-1 text-xs text-muted">
                  Reconnect to fetch your profile, check your repository and publish.
                </p>
              </div>
            </div>
            <Button asChild>
              <a href="/api/auth/github">
                <Github /> Reconnect GitHub
              </a>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Github className="size-4" /> Connected account
            </CardTitle>
            <Badge variant="success">
              <CheckCircle2 className="size-3" /> Active
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              {user.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element -- remote README/avatar images have no intrinsic size and must not go through the image optimizer
                <img
                  src={user.avatar}
                  alt={user.username}
                  width={48}
                  height={48}
                  className="size-12 rounded-full border border-border"
                />
              ) : null}
              <div className="flex-1">
                <p className="text-sm font-medium">
                  {user.name ?? user.username}{" "}
                  <span className="font-normal text-muted">@{connection.githubLogin}</span>
                </p>
                <p className="text-xs text-muted">
                  Connected {formatDate(connection.connectedAt)}
                </p>
              </div>
              <a
                href={`https://github.com/${user.username}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
              >
                View profile <ArrowUpRight className="size-3" />
              </a>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border p-4">
                <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted">
                  <KeyRound className="size-3.5" /> OAuth scopes
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {scopes.length ? (
                    scopes.map((scope) => (
                      <code
                        key={scope}
                        className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[11px] text-[#D4D4D8]"
                      >
                        {scope}
                      </code>
                    ))
                  ) : (
                    <span className="text-xs text-muted">Not reported by GitHub</span>
                  )}
                </div>
                {!scopes.some((scope) => scope === "public_repo" || scope === "repo") && (
                  <p className="mt-2 text-[11px] text-[#FBBF24]">
                    Missing <code>public_repo</code>: publishing will fail. Reconnect to grant it.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-border p-4">
                <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted">
                  <Lock className="size-3.5" /> Token storage
                </p>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  Encrypted with AES-256-GCM, stored server-side. Never exposed to the browser.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <form action={syncProfileForm}>
                <Button type="submit" variant="secondary" size="sm">
                  <RefreshCw /> Sync profile
                </Button>
              </form>
              <Button asChild variant="secondary" size="sm">
                <a href="/api/auth/github">
                  <ShieldCheck /> Re-authorize scopes
                </a>
              </Button>
              <DisconnectButton />
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <FileCode2 className="size-4 text-accent" /> Profile repository
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <p className="flex items-center justify-between">
              <span className="text-muted">Repository</span>
              <code className="rounded bg-white/[0.06] px-1.5 py-0.5">
                {user.username}/{user.username}
              </code>
            </p>
            {repositoryStatus?.error ? (
              <p className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 p-2.5 text-danger">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                {repositoryStatus.error}
              </p>
            ) : repositoryStatus ? (
              <>
                <p className="flex items-center justify-between">
                  <span className="text-muted">Repository status</span>
                  <Badge variant={repositoryStatus.exists ? "success" : "warning"}>
                    {repositoryStatus.exists ? "Exists" : "Will be created"}
                  </Badge>
                </p>
                <p className="flex items-center justify-between">
                  <span className="text-muted">README.md</span>
                  <Badge variant={repositoryStatus.readmeExists ? "success" : "default"}>
                    {repositoryStatus.readmeExists ? "Present" : "Empty / missing"}
                  </Badge>
                </p>
                <Button asChild size="sm" variant="secondary" className="w-full">
                  <a href={repositoryStatus.url} target="_blank" rel="noreferrer">
                    Open on GitHub <ArrowUpRight />
                  </a>
                </Button>
              </>
            ) : (
              <p className="text-muted">Connect GitHub to inspect your repository.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">What we can and cannot do</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-xs text-muted">
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" />
                Read your public profile and commit README.md to public repositories.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" />
                Create your <code>username/username</code> profile repository with your consent.
              </li>
              <li className="flex gap-2">
                <Lock className="mt-0.5 size-3.5 shrink-0 text-danger" />
                No access to private repositories, no access to your password or SSH keys.
              </li>
            </ul>
            <p className="mt-3 text-[11px] text-[#7A7A85]">
              Last profile sync: {timeAgo(user.lastSyncedAt)}.{" "}
              <Link href="/dashboard/settings" className="underline hover:text-muted">
                Manage settings
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
