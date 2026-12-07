import Link from "next/link";
import { ChevronDown, LogOut, RefreshCw, Settings } from "lucide-react";
import { Github } from "@/components/icons/github-icon";
import { Badge } from "@/components/ui/badge";
import { LanguageSelector } from "@/components/i18n/language-selector";
import { logout, syncProfileForm } from "@/server/actions/account";
import { getServerI18n } from "@/i18n/server";

export async function DashboardTopbar({
  username,
  avatar,
  name,
  connected,
}: {
  username: string;
  avatar: string | null;
  name: string | null;
  connected: boolean;
}) {
  const { t } = await getServerI18n();

  return (
    <header className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-border bg-background/80 px-6 backdrop-blur-xl lg:flex">
      <div className="flex items-center gap-3 text-sm">
        <span className="text-muted">{t("topbar.workspace")}</span>
        <span className="text-[#3F3F46]">/</span>
        <span className="font-medium">{username}</span>
        {connected ? (
          <Badge variant="success">
            <span className="size-1.5 rounded-full bg-success" /> {t("topbar.githubConnected")}
          </Badge>
        ) : (
          <Badge variant="warning">{t("topbar.githubDisconnected")}</Badge>
        )}
      </div>

      <div className="flex items-center gap-2">
        <LanguageSelector />
        <form action={syncProfileForm}>
          <button
            type="submit"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-xs font-medium text-muted transition hover:border-[#3F3F46] hover:text-foreground"
          >
            <RefreshCw className="size-3.5" /> {t("topbar.syncProfile")}
          </button>
        </form>

        <details className="relative">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-border py-1 pl-1 pr-2.5 transition hover:border-[#3F3F46]">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- remote README/avatar images have no intrinsic size and must not go through the image optimizer
              <img
                src={avatar}
                alt={t("topbar.avatarAlt", { username })}
                width={28}
                height={28}
                className="size-7 rounded-md"
              />
            ) : (
              <span className="grid size-7 place-items-center rounded-md bg-accent/20 text-xs">
                {username.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="text-xs font-medium">{name ?? username}</span>
            <ChevronDown className="size-3.5 text-muted" />
          </summary>
          <div className="absolute end-0 top-11 w-56 rounded-xl border border-border bg-[#131317] p-1.5 shadow-2xl">
            <div className="px-3 py-2">
              <p className="truncate text-xs font-medium">@{username}</p>
              <p className="mt-0.5 text-[11px] text-muted">{t("topbar.signedInWithGithub")}</p>
            </div>
            <div className="my-1 h-px bg-border" />
            <Link
              href="/dashboard/integration"
              className="flex items-center gap-2 rounded-md px-3 py-2 text-xs text-muted hover:bg-white/5 hover:text-foreground"
            >
              <Github className="size-3.5" /> {t("topbar.integration")}
            </Link>
            <Link
              href="/dashboard/settings"
              className="flex items-center gap-2 rounded-md px-3 py-2 text-xs text-muted hover:bg-white/5 hover:text-foreground"
            >
              <Settings className="size-3.5" /> {t("topbar.settings")}
            </Link>
            <div className="my-1 h-px bg-border" />
            <form action={logout}>
              <button
                type="submit"
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs text-danger hover:bg-danger/10"
              >
                <LogOut className="size-3.5" /> {t("topbar.signOut")}
              </button>
            </form>
          </div>
        </details>
      </div>
    </header>
  );
}
