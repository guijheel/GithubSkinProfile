import Link from "next/link";
import { ArrowUpRight, Check, Coffee, ExternalLink } from "lucide-react";
import { Logo } from "@/components/logo";
import { BackToTop } from "@/components/footer/back-to-top";
import { Github } from "@/components/icons/github-icon";
import { getServerI18n } from "@/i18n/server";
import { getSiteLinks } from "@/lib/site-links";

type FooterLink = {
  label: string;
  href: string;
  external?: boolean;
};

function FooterLinkItem({ link }: { link: FooterLink }) {
  const className =
    "inline-flex min-h-8 items-center gap-1 rounded-sm py-1 text-[13px] text-muted transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

  if (link.external) {
    return (
      <a href={link.href} target="_blank" rel="noreferrer" className={className}>
        {link.label}
      </a>
    );
  }

  return (
    <Link href={link.href} className={className}>
      {link.label}
    </Link>
  );
}

function FooterColumn({ id, title, links }: { id: string; title: string; links: FooterLink[] }) {
  if (links.length === 0) return null;

  return (
    <nav aria-labelledby={`footer-${id}`} className="min-w-0">
      <h2
        id={`footer-${id}`}
        className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8E8E98]"
      >
        {title}
      </h2>
      <ul className="mt-3 space-y-2">
        {links.map((link) => (
          <li key={`${id}-${link.label}-${link.href}`}>
            <FooterLinkItem link={link} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

export async function SiteFooter() {
  const { t } = await getServerI18n();
  const links = getSiteLinks();
  const repository = links.repository;

  const productLinks: FooterLink[] = [
    { label: t("nav.themeStudio"), href: "/dashboard/themes/new" },
    { label: t("footer.themeLibrary"), href: "/dashboard/themes" },
    { label: t("nav.marketplace"), href: "/dashboard/marketplace" },
    { label: t("nav.readmeBuilder"), href: "/dashboard/readme-builder" },
    { label: t("nav.widgets"), href: "/dashboard/widgets" },
    { label: t("footer.audits"), href: "/dashboard/project-health" },
  ];

  const resourceLinks: FooterLink[] = [
    { label: t("nav.documentation"), href: "/docs" },
    { label: t("footer.gettingStarted"), href: "/docs#quick-start" },
    ...(repository
      ? [
          { label: t("footer.repository"), href: repository, external: true },
          { label: t("footer.changelog"), href: `${repository}/releases`, external: true },
          { label: t("footer.reportBug"), href: `${repository}/issues/new?labels=bug`, external: true },
          {
            label: t("footer.featureRequests"),
            href: `${repository}/issues/new?labels=enhancement`,
            external: true,
          },
        ]
      : []),
  ];

  const communityLinks: FooterLink[] = [
    ...(repository
      ? [
          { label: t("footer.discussions"), href: `${repository}/discussions`, external: true },
          { label: t("footer.contribute"), href: `${repository}/blob/main/CONTRIBUTING.md`, external: true },
        ]
      : []),
    { label: t("footer.communityThemes"), href: "/dashboard/marketplace" },
    ...(repository
      ? [
          { label: t("footer.contributors"), href: `${repository}/graphs/contributors`, external: true },
          { label: t("footer.issues"), href: `${repository}/issues`, external: true },
        ]
      : []),
  ];

  const legalLinks: FooterLink[] = [
    { label: t("footer.privacy"), href: "/docs#privacy" },
    { label: t("footer.terms"), href: "/docs#license" },
    { label: t("footer.mitLicense"), href: "/docs#license" },
    ...(repository
      ? [
          {
            label: t("footer.securityPolicy"),
            href: `${repository}/blob/main/SECURITY.md`,
            external: true,
          },
        ]
      : []),
  ];

  const openSourcePoints = [
    t("footer.openSourceProject"),
    t("footer.openSourceLicensed"),
    t("footer.openSourceContributions"),
    t("footer.openSourceCommunity"),
  ];

  const coffee = links.coffee;
  const sponsor = links.sponsor;

  return (
    <footer className="border-t border-border bg-[#0B0B0E]">
      <div className="container-page py-12 sm:py-14">
        {coffee || sponsor ? (
          <section className="mb-10 rounded-2xl border border-[#FFDD00]/20 bg-[linear-gradient(120deg,rgba(255,221,0,0.08),rgba(124,92,252,0.06)_55%,transparent)] p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xl">
                <h2 className="text-lg font-semibold tracking-tight">{t("support.title")}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{t("support.description")}</p>
              </div>
              <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                {coffee ? (
                  <a
                    href={coffee}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#FFDD00] px-5 py-2.5 text-sm font-semibold text-[#111111] shadow-[0_10px_30px_-12px_rgba(255,221,0,0.7)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#FFE44D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFDD00] motion-reduce:transform-none motion-reduce:transition-none"
                  >
                    <Coffee className="size-4" aria-hidden="true" />
                    {t("support.cta")}
                    <ExternalLink className="size-3.5 opacity-60" aria-hidden="true" />
                  </a>
                ) : null}
                {sponsor ? (
                  <a
                    href={sponsor}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-muted transition hover:border-[#3F3F46] hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {t("support.sponsor")}
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>
          </section>
        ) : null}

        <div className="grid gap-9 md:grid-cols-2 lg:grid-cols-[1.5fr_repeat(4,minmax(0,1fr))] lg:gap-8">
          <div className="max-w-sm">
            <Link
              href="/"
              aria-label="GitSkin — home"
              className="inline-flex rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Logo variant="horizontal" className="h-9" loading="eager" />
            </Link>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">{t("footer.tagline")}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/[0.03] px-2.5 py-1 text-[10px] uppercase tracking-wide text-muted">
                <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
                {t("footer.openSource")}
              </span>
              <Link
                href="/docs#license"
                className="rounded-full border border-border bg-white/[0.03] px-2.5 py-1 text-[10px] uppercase tracking-wide text-muted transition hover:border-[#3F3F46] hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {t("footer.mitLicense")}
              </Link>
            </div>
            {repository ? (
              <a
                href={repository}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Github className="size-3.5" aria-hidden="true" />
                {t("footer.viewRepository")}
                <ArrowUpRight className="size-3" aria-hidden="true" />
              </a>
            ) : null}
          </div>

          <FooterColumn id="product" title={t("footer.product")} links={productLinks} />
          <FooterColumn id="resources" title={t("footer.resources")} links={resourceLinks} />
          <FooterColumn id="community" title={t("footer.community")} links={communityLinks} />
          <FooterColumn id="legal" title={t("footer.legal")} links={legalLinks} />
        </div>

        <div className="mt-10 rounded-2xl border border-border bg-black/20 p-4">
          <ul className="grid gap-2 text-[11px] text-muted sm:grid-cols-2 lg:grid-cols-4">
            {openSourcePoints.map((point) => (
              <li key={point} className="flex items-start gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-border pt-6 text-[11px] text-[#7A7A85] sm:flex-row sm:items-center sm:justify-between">
          <p>{t("footer.copyright", { year: new Date().getFullYear() })}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {repository ? (
              <a
                href={repository}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Github className="size-3.5" aria-hidden="true" />
                GitHub
              </a>
            ) : null}
            {coffee ? (
              <a
                href={coffee}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Coffee className="size-3.5" aria-hidden="true" />
                Buy Me a Coffee
              </a>
            ) : null}
            <BackToTop label={t("footer.backToTop")} />
          </div>
        </div>
      </div>
    </footer>
  );
}
