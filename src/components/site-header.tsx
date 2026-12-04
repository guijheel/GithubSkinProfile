"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Menu, X, ArrowRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { Github } from "@/components/icons/github-icon";
import { LanguageSelector } from "@/components/i18n/language-selector";
import { Button } from "@/components/ui/button";

export function SiteHeader({ username }: { username?: string | null }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/#features", label: t("nav.features") },
    { href: "/#templates", label: t("nav.templates") },
    { href: "/#how-it-works", label: t("nav.howItWorks") },
    { href: "/#security", label: t("nav.security") },
    { href: "/docs", label: t("nav.docs") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-background/80 backdrop-blur-xl">
      <div className="container-page flex h-16 items-center justify-between">
        <Link href="/" aria-label="GitSkin — home">
          <Logo priority />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label={t("nav.mainNav")}>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm text-muted transition hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <LanguageSelector />
          {username ? (
            <Button asChild size="sm" variant="secondary">
              <Link href="/dashboard">
                {t("nav.dashboard")} <ArrowRight />
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/docs">{t("nav.documentation")}</Link>
              </Button>
              <Button asChild size="sm">
                <a href="/api/auth/github">
                  <Github /> {t("nav.continueWithGithub")}
                </a>
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="grid size-9 place-items-center rounded-lg border border-border text-muted lg:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={t("nav.toggleMenu")}
        >
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-border bg-background px-5 py-4 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label={t("nav.mobileNav")}>
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-white/5 hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <LanguageSelector className="mt-4 w-full [&_select]:w-full" />
          <Button asChild className="mt-4 w-full">
            <a href={username ? "/dashboard" : "/api/auth/github"}>
              <Github />
              {username ? t("nav.openDashboard") : t("nav.continueWithGithub")}
            </a>
          </Button>
        </div>
      )}
    </header>
  );
}
