import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Code2,
  Eye,
  GitBranch,
  KeyRound,
  Layers,
  Lock,
  MousePointerClick,
  Paintbrush,
  Palette,
  Rocket,
  ShieldCheck,
  Sparkles,
  Star,
  Wand2,
  Zap,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { JsonLd } from "@/components/seo/json-ld";
import { Github } from "@/components/icons/github-icon";
import { LiveDemo } from "@/components/landing/live-demo";
import { TemplateThumbnail } from "@/components/template-thumbnail";
import { Reveal } from "@/components/reveal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SKIN_TEMPLATES } from "@/lib/skin/templates";
import { BUILTIN_THEME_COUNT } from "@/lib/themes/builtin";
import { THEME_COMPOSITIONS } from "@/lib/themes/catalog";
import { getCurrentUser } from "@/lib/session";
import { getServerI18n } from "@/i18n/server";
import { buildFaqPage, buildSoftwareApplication, getSiteUrl } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: { canonical: `${getSiteUrl()}/` },
};

const FEATURE_ICONS = {
  editor: Palette,
  widgets: Layers,
  preview: Eye,
  publishing: Rocket,
  themeStudio: Paintbrush,
  ai: Wand2,
  history: GitBranch,
} as const;

const STEP_ICONS = {
  connect: Github,
  design: MousePointerClick,
  publish: Rocket,
} as const;

const SECURITY_ICONS = [Lock, KeyRound, ShieldCheck, Eye] as const;

export default async function LandingPage() {
  const { t, locale } = await getServerI18n();
  const user = await getCurrentUser();
  const featured = SKIN_TEMPLATES.slice(0, 6);
  const base = getSiteUrl();

  const features = [
    {
      icon: FEATURE_ICONS.editor,
      title: t("landing.features.items.editor.title"),
      description: t("landing.features.items.editor.description"),
    },
    {
      icon: FEATURE_ICONS.widgets,
      title: t("landing.features.items.widgets.title"),
      description: t("landing.features.items.widgets.description"),
    },
    {
      icon: FEATURE_ICONS.preview,
      title: t("landing.features.items.preview.title"),
      description: t("landing.features.items.preview.description"),
    },
    {
      icon: FEATURE_ICONS.publishing,
      title: t("landing.features.items.publishing.title"),
      description: t("landing.features.items.publishing.description"),
    },
    {
      icon: FEATURE_ICONS.themeStudio,
      title: t("landing.features.items.themeStudio.title"),
      description: t("landing.features.items.themeStudio.description", {
        themes: BUILTIN_THEME_COUNT,
        compositions: THEME_COMPOSITIONS.length,
      }),
    },
    {
      icon: FEATURE_ICONS.ai,
      title: t("landing.features.items.ai.title"),
      description: t("landing.features.items.ai.description"),
    },
    {
      icon: FEATURE_ICONS.history,
      title: t("landing.features.items.history.title"),
      description: t("landing.features.items.history.description"),
    },
  ];

  const steps = [
    {
      number: "01",
      icon: STEP_ICONS.connect,
      title: t("landing.howItWorks.steps.connect.title"),
      description: t("landing.howItWorks.steps.connect.description"),
    },
    {
      number: "02",
      icon: STEP_ICONS.design,
      title: t("landing.howItWorks.steps.design.title"),
      description: t("landing.howItWorks.steps.design.description"),
    },
    {
      number: "03",
      icon: STEP_ICONS.publish,
      title: t("landing.howItWorks.steps.publish.title"),
      description: t("landing.howItWorks.steps.publish.description"),
    },
  ];

  const faq = [
    {
      question: t("landing.faq.items.interface.question"),
      answer: t("landing.faq.items.interface.answer"),
    },
    {
      question: t("landing.faq.items.permissions.question"),
      answer: t("landing.faq.items.permissions.answer"),
    },
    {
      question: t("landing.faq.items.readme.question"),
      answer: t("landing.faq.items.readme.answer"),
    },
    {
      question: t("landing.faq.items.tokens.question"),
      answer: t("landing.faq.items.tokens.answer"),
    },
    {
      question: t("landing.faq.items.openSource.question"),
      answer: t("landing.faq.items.openSource.answer"),
    },
  ];

  const securityPoints = [
    t("landing.security.points.encryption"),
    t("landing.security.points.pkce"),
    t("landing.security.points.scopes"),
    t("landing.security.points.confirmation"),
  ];

  const highlights = [
    {
      icon: Zap,
      title: t("landing.highlights.preview.title"),
      text: t("landing.highlights.preview.text"),
    },
    {
      icon: Code2,
      title: t("landing.highlights.api.title"),
      text: t("landing.highlights.api.text"),
    },
    {
      icon: Star,
      title: t("landing.highlights.community.title"),
      text: t("landing.highlights.community.text"),
    },
  ];

  return (
    <div className="relative">
      <JsonLd data={buildSoftwareApplication(base)} />
      <JsonLd
        data={buildFaqPage(
          faq.map((item) => ({ question: item.question, answer: item.answer })),
        )}
      />
      <SiteHeader username={user?.username} />

      <main id="main" lang={locale}>
        {/* Hero ------------------------------------------------------------- */}
        <section className="relative overflow-hidden pb-16 pt-16 sm:pt-24">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[640px] glow" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] grid-bg" />

          <div className="container-page relative">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-border bg-white/[0.03] px-3 py-1 text-xs text-muted">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-2 animate-pulse-ring rounded-full bg-success" />
                  <span className="relative inline-flex size-2 rounded-full bg-success" />
                </span>
                {t("landing.hero.badge")}
              </div>

              <h1 className="mt-7 text-balance text-5xl font-semibold tracking-[-0.03em] sm:text-6xl lg:text-7xl">
                {t("landing.hero.titleLine1")}
                <span className="block bg-gradient-to-r from-[#B7A6FF] via-[#C4B5FD] to-[#60A5FA] bg-clip-text text-transparent">
                  {t("landing.hero.titleLine2")}
                </span>
              </h1>

              <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-muted sm:text-lg">
                {t("landing.hero.description")}
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <a href="/api/auth/github">
                    <Github /> {t("landing.hero.primaryCta")}
                  </a>
                </Button>
                <Button asChild size="lg" variant="secondary" className="w-full sm:w-auto">
                  <Link href="#templates">
                    {t("landing.hero.secondaryCta")} <ArrowRight />
                  </Link>
                </Button>
              </div>

              <p className="mt-4 text-xs text-[#7A7A85]">
                {t("landing.hero.note")}
              </p>
            </div>

            <div className="mt-14">
              <Reveal>
                <LiveDemo />
              </Reveal>
            </div>

            <div className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-4 text-center sm:grid-cols-4">
              {[
                [String(BUILTIN_THEME_COUNT), t("landing.stats.themes")],
                ["7", t("landing.stats.widgets")],
                ["1", t("landing.stats.click")],
                ["0", t("landing.stats.yaml")],
              ].map(([value, label]) => (
                <div key={label}>
                  <p className="text-2xl font-semibold tracking-tight">{value}</p>
                  <p className="text-xs text-muted">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works ----------------------------------------------------- */}
        <section id="how-it-works" className="border-t border-white/[0.06] py-20 sm:py-24">
          <div className="container-page">
            <SectionHeading
              eyebrow={t("landing.howItWorks.eyebrow")}
              title={t("landing.howItWorks.title")}
              description={t("landing.howItWorks.description")}
            />
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => (
                <Reveal key={step.number} delay={index * 0.08}>
                  <div className="panel card-hover h-full p-6">
                    <div className="flex items-center justify-between">
                      <span className="grid size-10 place-items-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
                        <step.icon className="size-5" />
                      </span>
                      <span className="font-mono text-xs text-[#52525B]">{step.number}</span>
                    </div>
                    <h3 className="mt-5 text-base font-semibold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{step.description}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Templates -------------------------------------------------------- */}
        <section id="templates" className="border-t border-white/[0.06] py-20 sm:py-24">
          <div className="container-page">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <SectionHeading
                align="left"
                eyebrow={t("landing.templates.eyebrow")}
                title={t("landing.templates.title")}
                description={t("landing.templates.description")}
              />
              <Button asChild variant="secondary">
                <a href="/api/auth/github?next=/dashboard/templates">
                  {t("landing.templates.browseAll")} <ArrowRight />
                </a>
              </Button>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((template, index) => (
                <Reveal key={template.id} delay={Math.min(index * 0.05, 0.2)}>
                  <Link
                    href={`/api/auth/github?next=/dashboard/templates`}
                    className="group block overflow-hidden rounded-2xl border border-border bg-card transition hover:border-[#3F3F46]"
                  >
                    <TemplateThumbnail template={template} className="h-44" />
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold">{template.name}</h3>
                        <Badge>{template.category}</Badge>
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
                        {template.description}
                      </p>
                      <div className="mt-4 flex items-center justify-between">
                        <div className="flex gap-1.5">
                          {[
                            template.config.theme.accent,
                            template.config.theme.badge,
                            template.config.theme.background,
                            template.config.theme.text,
                          ].map((color, colorIndex) => (
                            <span
                              key={`${color}-${colorIndex}`}
                              className="size-3.5 rounded-full border border-white/10"
                              style={{ background: color }}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-muted transition group-hover:text-foreground">
                          {t("landing.templates.use")} →
                        </span>
                      </div>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Features --------------------------------------------------------- */}
        <section id="features" className="border-t border-white/[0.06] py-20 sm:py-24">
          <div className="container-page">
            <SectionHeading
              eyebrow={t("landing.features.eyebrow")}
              title={t("landing.features.title")}
              description={t("landing.features.description")}
            />
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature, index) => (
                <Reveal key={feature.title} delay={Math.min(index * 0.05, 0.25)}>
                  <div className="panel card-hover h-full p-6">
                    <feature.icon className="size-5 text-accent" />
                    <h3 className="mt-4 text-sm font-semibold">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{feature.description}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Security --------------------------------------------------------- */}
        <section id="security" className="border-t border-white/[0.06] py-20 sm:py-24">
          <div className="container-page grid items-center gap-12 lg:grid-cols-2">
            <div>
              <SectionHeading
                align="left"
                eyebrow={t("landing.security.eyebrow")}
                title={t("landing.security.title")}
                description={t("landing.security.description")}
              />
              <ul className="mt-8 space-y-4">
                {securityPoints.map((text, index) => {
                  const ItemIcon = SECURITY_ICONS[index] ?? Lock;
                  return (
                    <li key={text} className="flex gap-3 text-sm text-muted">
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-success/10 text-success">
                        <ItemIcon className="size-3.5" />
                      </span>
                      {text}
                    </li>
                  );
                })}
              </ul>
            </div>

            <Reveal className="panel overflow-hidden">
              <div className="flex items-center justify-between border-b border-border px-4 py-2.5 text-xs text-muted">
                <span>lib/crypto.ts</span>
                <Badge variant="success">{t("landing.security.serverOnly")}</Badge>
              </div>
              <pre className="overflow-x-auto p-5 text-[12.5px] leading-relaxed text-[#D4D4D8]">
                <code>{`export function encryptToken(plaintext: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(
    "aes-256-gcm",
    encryptionKey(), // TOKEN_ENCRYPTION_KEY
    iv,
  );
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  return [iv, cipher.getAuthTag(), encrypted]
    .map((part) => part.toString("base64url"))
    .join(".");
}`}</code>
              </pre>
              <div className="flex items-center gap-2 border-t border-border px-4 py-3 text-xs text-muted">
                <Check className="size-3.5 text-success" /> {t("landing.security.note")}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Proof / quote ---------------------------------------------------- */}
        <section className="border-t border-white/[0.06] py-16">
          <div className="container-page grid gap-6 md:grid-cols-3">
            {highlights.map((item) => (
              <div key={item.title} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.04] text-accent">
                  <item.icon className="size-5" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold">{item.title}</h3>
                  <p className="mt-1 text-sm text-muted">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ -------------------------------------------------------------- */}
        <section id="faq" className="border-t border-white/[0.06] py-20 sm:py-24">
          <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <SectionHeading
              align="left"
              eyebrow={t("landing.faq.eyebrow")}
              title={t("landing.faq.title")}
              description={t("landing.faq.description")}
            />
            <div className="divide-y divide-border rounded-2xl border border-border bg-card">
              {faq.map((item) => (
                <details key={item.question} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium">
                    {item.question}
                    <span className="text-muted transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA -------------------------------------------------------------- */}
        <section className="border-t border-white/[0.06] py-20">
          <div className="container-page">
            <div className="relative overflow-hidden rounded-3xl border border-accent/25 bg-gradient-to-br from-[#1A1530] via-[#121216] to-[#0C1626] p-8 text-center sm:p-14">
              <div className="pointer-events-none absolute inset-0 glow opacity-80" />
              <div className="relative">
                <Sparkles className="mx-auto size-6 text-accent" />
                <h2 className="mt-4 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
                  {t("landing.cta.title")}
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-sm text-muted sm:text-base">
                  {t("landing.cta.description")}
                </p>
                <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                  <Button asChild size="lg">
                    <a href="/api/auth/github">
                      <Github /> {t("landing.cta.primary")}
                    </a>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link href="/docs">{t("landing.cta.secondary")}</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  description: string;
  align?: "center" | "left";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-xl"}>
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">{eyebrow}</p>
      <h2 className="mt-3 text-balance text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
        {title}
      </h2>
      <p className="mt-3 text-pretty text-sm leading-relaxed text-muted sm:text-base">
        {description}
      </p>
    </div>
  );
}

