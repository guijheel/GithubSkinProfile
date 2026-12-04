"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/i18n/language-selector";
import {
  Activity,
  BookOpen,
  Boxes,
  FileText,
  History,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Palette,
  Paintbrush,
  Settings,
  ShieldCheck,
  Store,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { Github } from "@/components/icons/github-icon";
import { logout } from "@/server/actions/account";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", labelKey: "nav.overview", icon: LayoutDashboard, groupKey: "nav.workspace" },
  { href: "/dashboard/audit", labelKey: "nav.profileAudit", icon: ShieldCheck, tag: "New", groupKey: "nav.workspace" },
  { href: "/dashboard/skins", labelKey: "nav.mySkins", icon: LayersIcon, groupKey: "nav.workspace" },
  { href: "/dashboard/editor", labelKey: "nav.skinEditor", icon: Paintbrush, groupKey: "nav.workspace" },
  { href: "/dashboard/themes", labelKey: "nav.themeStudio", icon: Palette, tag: "New", groupKey: "nav.workspace" },
  { href: "/dashboard/readme-builder", labelKey: "nav.readmeBuilder", icon: FileText, groupKey: "nav.workspace" },
  { href: "/dashboard/widgets", labelKey: "nav.widgets", icon: Boxes, groupKey: "nav.workspace" },
  { href: "/dashboard/templates", labelKey: "nav.templates", icon: LayoutTemplate, groupKey: "nav.workspace" },
  { href: "/dashboard/marketplace", labelKey: "nav.marketplace", icon: Store, tag: "New", groupKey: "nav.workspace" },
  { href: "/dashboard/integration", labelKey: "nav.integration", icon: Github, groupKey: "nav.workspace" },
  { href: "/dashboard/deployments", labelKey: "nav.deployments", icon: History, groupKey: "nav.workspace" },
  { href: "/dashboard/settings", labelKey: "nav.settings", icon: Settings, groupKey: "nav.workspace" },
  { href: "/dashboard/project-health", labelKey: "nav.projectHealth", icon: Activity, tag: "New", groupKey: "nav.developerTools" },
] as const;

function LayersIcon(props: React.ComponentProps<typeof LayoutDashboard>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="m12 2 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5" />
      <path d="m3 17 9 5 9-5" />
    </svg>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t } = useTranslation();

  return (
    <nav className="flex flex-col gap-0.5" aria-label="Dashboard">
      {NAV.map((item, index) => {
        const startsGroup = index === 0 || NAV[index - 1]?.groupKey !== item.groupKey;
        const active =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);
        return (
          <div key={item.href} className={cn(startsGroup && index > 0 && "mt-4")}>
            {startsGroup ? (
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8E8E98]">
                {t(item.groupKey)}
              </p>
            ) : null}
          <Link
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition",
              active
                ? "bg-white/[0.06] text-foreground shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]"
                : "text-[#8E8E98] hover:bg-white/[0.03] hover:text-foreground",
            )}
          >
            <item.icon
              className={cn("size-4 shrink-0", active ? "text-accent" : "text-[#6E6E78]")}
            />
            <span className="flex-1">{t(item.labelKey)}</span>
            {"tag" in item && item.tag ? (
              <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#B7A6FF]">
                {item.tag}
              </span>
            ) : null}
          </Link>
          </div>
        );
      })}
    </nav>
  );
}

export function DashboardSidebar() {
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
        <Link href="/dashboard" aria-label={t("a11y.dashboardHome")}>
          <Logo variant="icon" priority />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="grid size-9 place-items-center rounded-lg border border-border text-muted"
          aria-label={t("a11y.openNavigation")}
        >
          <Menu className="size-4" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute start-0 top-0 h-full w-[280px] border-e border-border bg-[#0B0B0E] p-4">
            <div className="flex items-center justify-between">
              <Logo variant="horizontal" />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid size-8 place-items-center rounded-lg text-muted hover:bg-white/5"
                aria-label={t("a11y.closeNavigation")}
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-6">
              <NavList onNavigate={() => setOpen(false)} />
            </div>
            <div className="mt-6 space-y-2 border-t border-border pt-4">
              <LanguageSelector className="w-full px-1" />
              <Link
                href="/docs"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-muted hover:bg-white/5"
              >
                <BookOpen className="size-4" /> {t("nav.documentation")}
              </Link>
              <form action={logout}>
                <button
                  type="submit"
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-danger hover:bg-danger/10"
                >
                  <LogOut className="size-4" /> {t("nav.signOut")}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-[248px] flex-col border-e border-border bg-[#0B0B0E] lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link href="/dashboard" aria-label={t("a11y.dashboardHome")}>
            <Logo variant="horizontal" />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-4 pt-1">
          <NavList />
        </div>
        <div className="space-y-2 border-t border-border p-3">
          <LanguageSelector className="w-full px-1" />
          <Link
            href="/docs"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-muted transition hover:bg-white/[0.03] hover:text-foreground"
          >
            <BookOpen className="size-4 text-[#6E6E78]" /> {t("nav.documentation")}
          </Link>
          <p className="mt-2 px-3 text-[10px] text-[#8E8E98]">v0.1 · MIT licensed</p>
        </div>
      </aside>
    </>
  );
}
