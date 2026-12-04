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
import { Logo } from "@/components/logo";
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
import { buildFaqPage, buildSoftwareApplication, getSiteUrl } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: { canonical: `${getSiteUrl()}/` },
};

const FEATURES = [
  {
    icon: Palette,
    title: "Visual skin editor",
    description:
      "Colors, banners, typography and layout controls in one panel — with a GitHub-accurate preview that updates as you type.",
  },
  {
    icon: Layers,
    title: "Widgets that actually render",
    description:
      "Stats, top languages, streak, trophies, activity graphs, social badges and a visitor counter, all themeable.",
  },
  {
    icon: Eye,
    title: "Live GitHub preview",
    description:
      "See your profile the way visitors do, on desktop and mobile, before anything is published.",
  },
  {
    icon: Rocket,
    title: "One-click publishing",
    description:
      "We create your profile repository if needed, back up the existing README and commit the new one via the GitHub API.",
  },
  {
    icon: Paintbrush,
    title: "Theme Studio",
    description:
      `A full theme system: ${BUILTIN_THEME_COUNT} built-in themes across ${THEME_COMPOSITIONS.length} compositions, including a 50-theme 3D collection, an independent animation engine, a theme mixer, a visual + JSON builder, undo/redo, autosave, import/export and community publishing.`,
  },
  {
    icon: Wand2,
    title: "AI profile generator",
    description:
      "Describe your role and skills; get a structured, professional README draft you can edit before publishing.",
  },
  {
    icon: GitBranch,
    title: "Version history",
    description:
      "Every deployment snapshots the previous README. Restore any version at any time — nothing is lost.",
  },
];

const STEPS = [
  {
    number: "01",
    icon: Github,
    title: "Connect GitHub",
    description:
      "Sign in with OAuth. We request read:user and public_repo — never your password, never write access to private repos.",
  },
  {
    number: "02",
    icon: MousePointerClick,
    title: "Design your skin",
    description:
      "Start from a template or a blank canvas. Tune the palette, add widgets and write your story in the README builder.",
  },
  {
    number: "03",
    icon: Rocket,
    title: "Publish in one click",
    description:
      "Review the exact diff, confirm, and your profile README is committed to GitHub. Restore older versions anytime.",
  },
];

const FAQ = [
  {
    question: "Does this change GitHub's interface?",
    answer:
      "No — and no tool can. GitHub does not allow custom CSS on profiles. GitSkin customizes what GitHub does let you control: your profile README, its images, badges, stats cards, banners and layout. The result is a profile that feels completely custom while staying compatible with GitHub.",
  },
  {
    question: "Which permissions does the GitHub app request?",
    answer:
      "read:user to read your public profile, user:email (optional) to display your email, and public_repo to create the <username>/<username> repository and commit its README. We never request access to private repositories and never ask for your password.",
  },
  {
    question: "Will my existing README be overwritten?",
    answer:
      "Never silently. Before publishing you see the full diff and a confirmation dialog. Before writing, we snapshot the current README into your version history so you can restore it at any time.",
  },
  {
    question: "Where are my access tokens stored?",
    answer:
      "Access tokens are encrypted with AES-256-GCM using a server-only key, stored in PostgreSQL and never sent to the browser. The browser only receives an opaque, httpOnly session cookie.",
  },
  {
    question: "Is the project open source?",
    answer:
      "Yes. GitSkin is released under the MIT license. You can self-host it with your own GitHub OAuth app and any PostgreSQL database.",
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  const featured = SKIN_TEMPLATES.slice(0, 6);
  const base = getSiteUrl();

  return (
    <div className="relative">
      <JsonLd data={buildSoftwareApplication(base)} />
      <JsonLd
        data={buildFaqPage(
          FAQ.map((item) => ({ question: item.question, answer: item.answer })),
        )}
      />
      <SiteHeader username={user?.username} />

      <main id="main" lang="en">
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
                Open source · MIT licensed · Publish with the GitHub API
              </div>

              <h1 className="mt-7 text-balance text-5xl font-semibold tracking-[-0.03em] sm:text-6xl lg:text-7xl">
                Your GitHub.
                <span className="block bg-gradient-to-r from-[#B7A6FF] via-[#C4B5FD] to-[#60A5FA] bg-clip-text text-transparent">
                  Your Identity.
                </span>
              </h1>

              <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-muted sm:text-lg">
                Design your GitHub profile, customize every detail and publish your new identity
                in one click.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <a href="/api/auth/github">
                    <Github /> Start for free
                  </a>
                </Button>
                <Button asChild size="lg" variant="secondary" className="w-full sm:w-auto">
                  <Link href="#templates">
                    Explore templates <ArrowRight />
                  </Link>
                </Button>
              </div>

              <p className="mt-4 text-xs text-[#7A7A85]">
                Free forever for the core editor · No credit card · Revoke access anytime
              </p>
            </div>

            <div className="mt-14">
              <Reveal>
                <LiveDemo />
              </Reveal>
            </div>

            <div className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-4 text-center sm:grid-cols-4">
              {[
                [String(BUILTIN_THEME_COUNT), "built-in themes"],
                ["7", "README widgets"],
                ["1", "click to publish"],
                ["0", "lines of YAML"],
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
              eyebrow="How it works"
              title="From blank profile to shipped identity in minutes"
              description="No YAML, no badge-hunting, no copy-pasting broken URLs. Three steps, fully reversible."
            />
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {STEPS.map((step, index) => (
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
                eyebrow="Template gallery"
                title="Start from a look that fits who you are"
                description="Ten hand-tuned starting points. Every color, section and widget stays editable."
              />
              <Button asChild variant="secondary">
                <a href="/api/auth/github?next=/dashboard/templates">
                  Browse all templates <ArrowRight />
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
                          ].map((color) => (
                            <span
                              key={color}
                              className="size-3.5 rounded-full border border-white/10"
                              style={{ background: color }}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-muted transition group-hover:text-foreground">
                          Use template →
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
              eyebrow="Everything included"
              title="A studio, not a Markdown snippet generator"
              description="Every widget is wired to a real service, every change is previewable, and publishing goes through the GitHub REST API."
            />
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature, index) => (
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
                eyebrow="Security & privacy"
                title="Built to handle OAuth tokens the right way"
                description="The editor runs in your browser; tokens never leave the server."
              />
              <ul className="mt-8 space-y-4">
                {[
                  [Lock, "AES-256-GCM encrypted access tokens, stored server-side in PostgreSQL."],
                  [KeyRound, "OAuth Authorization Code flow with PKCE and state verification."],
                  [ShieldCheck, "Minimal scopes: read:user, user:email, public_repo. No private repos."],
                  [Eye, "Explicit confirmation and diff review before any GitHub write."],
                ].map(([Icon, text]) => {
                  const ItemIcon = Icon as typeof Lock;
                  return (
                    <li key={text as string} className="flex gap-3 text-sm text-muted">
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-success/10 text-success">
                        <ItemIcon className="size-3.5" />
                      </span>
                      {text as string}
                    </li>
                  );
                })}
              </ul>
            </div>

            <Reveal className="panel overflow-hidden">
              <div className="flex items-center justify-between border-b border-border px-4 py-2.5 text-xs text-muted">
                <span>lib/crypto.ts</span>
                <Badge variant="success">server only</Badge>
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
                <Check className="size-3.5 text-success" /> Tokens are never included in API
                responses or client bundles.
              </div>
            </Reveal>
          </div>
        </section>

        {/* Proof / quote ---------------------------------------------------- */}
        <section className="border-t border-white/[0.06] py-16">
          <div className="container-page grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Zap,
                title: "Instant preview",
                text: "State-driven rendering, no server round-trip needed while you edit.",
              },
              {
                icon: Code2,
                title: "Real API calls",
                text: "Octokit-compatible REST calls with conflict detection and backups.",
              },
              {
                icon: Star,
                title: "Community skins",
                text: "Publish your skin to the marketplace, share a link, or install someone else's.",
              },
            ].map((item) => (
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
              eyebrow="FAQ"
              title="Straight answers before you connect"
              description="Anything else? Read the documentation or open an issue on GitHub."
            />
            <div className="divide-y divide-border rounded-2xl border border-border bg-card">
              {FAQ.map((item) => (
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
                  Your profile is the first thing they read.
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-sm text-muted sm:text-base">
                  Make it count. Build a skin, preview it live and publish it to GitHub in under
                  five minutes.
                </p>
                <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                  <Button asChild size="lg">
                    <a href="/api/auth/github">
                      <Github /> Start for free
                    </a>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link href="/docs">Read the docs</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06] py-12">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-8 sm:flex-row">
            <div className="max-w-sm">
              <Logo variant="horizontal" className="h-7" />
              <p className="mt-3 text-xs leading-relaxed text-muted">
                An open-source studio for GitHub profile identities. MIT licensed. Not affiliated
                with GitHub, Inc.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3">
              <FooterColumn
                title="Product"
                links={[
                  ["Templates", "/#templates"],
                  ["Features", "/#features"],
                  ["Documentation", "/docs"],
                ]}
              />
              <FooterColumn
                title="Account"
                links={[
                  ["Sign in with GitHub", "/api/auth/github"],
                  ["Dashboard", "/dashboard"],
                  ["Marketplace", "/dashboard/marketplace"],
                ]}
              />
              <FooterColumn
                title="Legal"
                links={[
                  ["MIT License", "/docs#license"],
                  ["Security", "/#security"],
                  ["Privacy", "/docs#privacy"],
                ]}
              />
            </div>
          </div>
          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/[0.06] pt-6 text-xs text-[#7A7A85] sm:flex-row">
            <p>© {new Date().getFullYear()} GitSkin.</p>
            <p className="flex items-center gap-1.5">
              <Lock className="size-3" /> Tokens encrypted · OAuth with PKCE
            </p>
          </div>
        </div>
      </footer>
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

function FooterColumn({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wider text-[#7A7A85]">{title}</p>
      <ul className="mt-3 space-y-2">
        {links.map(([label, href]) => (
          <li key={label}>
            <Link href={href} className="text-xs text-muted transition hover:text-foreground">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
