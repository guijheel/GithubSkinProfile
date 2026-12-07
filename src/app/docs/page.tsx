import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { JsonLd } from "@/components/seo/json-ld";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/session";
import { buildTechArticle, getSiteUrl } from "@/lib/seo";
import { BUILTIN_THEME_COUNT } from "@/lib/themes/builtin";

const DOCS_DESCRIPTION =
  "Install GitSkin, configure GitHub OAuth, design a profile README, publish with the GitHub API, restore versions and self-host the open-source studio.";

export const metadata: Metadata = {
  title: "Documentation — setup, OAuth and self-hosting",
  alternates: { canonical: "/docs" },
  description: DOCS_DESCRIPTION,
  openGraph: {
    type: "article",
    title: "GitSkin documentation — setup, OAuth and self-hosting",
    description: DOCS_DESCRIPTION,
    url: "/docs",
    images: [{ url: "/branding/og-image.png", width: 1200, height: 630, alt: "GitSkin" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "GitSkin documentation",
    description: DOCS_DESCRIPTION,
    images: ["/branding/og-image.png"],
  },
};

const sections = [
  {
    id: "quick-start",
    title: "Quick start",
    body: (
      <>
        <p>
          GitSkin is a Next.js application. The core flow — connect, design, preview,
          publish — works as soon as you provide a PostgreSQL database and a GitHub OAuth app.
        </p>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          <li>Copy <code>.env.example</code> to <code>.env</code> and fill in the values.</li>
          <li>Run <code>npm run db:deploy</code> to apply the versioned migrations.</li>
          <li>Run <code>npm run dev</code> and open <code>http://localhost:3000</code>.</li>
        </ol>
        <Code>{`npm install
cp .env.example .env
npm run db:deploy
npm run dev`}</Code>
      </>
    ),
  },
  {
    id: "github-oauth",
    title: "GitHub OAuth setup",
    body: (
      <>
        <p>
          Create an OAuth app at{" "}
          <a href="https://github.com/settings/developers" target="_blank" rel="noreferrer">
            github.com/settings/developers
          </a>{" "}
          → <strong>New OAuth App</strong>.
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            <strong>Homepage URL</strong>: your APP_URL (e.g. <code>http://localhost:3000</code>).
          </li>
          <li>
            <strong>Authorization callback URL</strong>:{" "}
            <code>http://localhost:3000/api/auth/github/callback</code>.
          </li>
          <li>
            Copy the Client ID and Client Secret into <code>GITHUB_CLIENT_ID</code> and{" "}
            <code>GITHUB_CLIENT_SECRET</code>.
          </li>
        </ul>
        <p className="mt-3">
          The app uses the Authorization Code flow with PKCE (S256), a random <code>state</code>
          verified against an httpOnly cookie, and stores tokens encrypted with AES-256-GCM.
        </p>
        <Code>{`GITHUB_OAUTH_SCOPES="read:user user:email public_repo"`}</Code>
        <p>
          <code>public_repo</code> is required to create your profile repository and commit its
          README. The app never requests <code>repo</code>, so private repositories stay untouched.
        </p>
      </>
    ),
  },
  {
    id: "designing",
    title: "Designing a skin",
    body: (
      <>
        <p>
          Open <strong>Skin Editor</strong> from the dashboard. The left panel contains identity,
          theme, header, widgets and custom sections; the right panel is a GitHub-accurate
          preview that updates instantly.
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            <strong>Theme</strong> controls the colors used inside images and badges (stats cards,
            banners, shields). GitHub does not allow custom CSS on profiles, so these are the
            supported customization surfaces.
          </li>
          <li>
            <strong>Widgets</strong> are rendered by public services (github-readme-stats,
            streak-stats, trophy, activity graph, shields.io, komarev).
          </li>
          <li>
            <strong>Save</strong> stores the configuration; nothing reaches GitHub until you press
            Apply to GitHub.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "theme-studio",
    title: "Theme Studio & theme format",
    body: (
      <>
        <p>
          <strong>Theme Studio</strong> is a full theme system on top of the skin engine. Open{" "}
          <strong>Theme Studio</strong> in the sidebar to browse the library ({BUILTIN_THEME_COUNT} built-in themes
          across every category, including 50 3D themes, plus your own), preview, compare, apply, duplicate, favorite or
          export any theme.
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            <strong>Builder</strong>: visual editors for colors, typography, component geometry,
            banners, widgets and metadata, plus an advanced JSON editor and custom CSS variables.
            Undo/redo, local draft backup and debounced autosave are built in.
          </li>
          <li>
            <strong>Apply</strong>: converts the theme into a skin configuration and generates the
            README (banner, stats, streak, badges, dividers). Create a new skin or apply the colors
            to your active skin.
          </li>
          <li>
            <strong>Import</strong>: JSON, ZIP (read in the browser), public HTTPS URL, or a public
            GitHub repository. Every import is validated and previewed before it is stored.
          </li>
          <li>
            <strong>Export</strong>: JSON, ZIP (`theme.json`, README, token docs, license) or a
            public GitHub repository with the theme files committed through the Contents API.
          </li>
          <li>
            <strong>Community</strong>: publish a theme, then collect likes, ratings, installs and
            downloads on its public page at <code>/theme/&lt;slug&gt;</code>.
          </li>
        </ul>
        <p className="mt-3">
          The theme format is versioned (<code>schemaVersion: &quot;1.1.0&quot;</code>, 1.x accepted,
          1.0.0
          auto-upgraded), stable and documented in <code>THEME_FORMAT.md</code> at the repository
          root. A theme now carries a <strong>composition</strong> (hero split, poster, magazine,
          bento, terminal, HUD, timeline, sidebar, stacked bands, floating canvas) and an
          independent <strong>animation pack</strong>. Both render in the generated GitHub Pages
          site and in the Theme Studio preview. GitHub READMEs cannot receive CSS, so typography,
          geometry and motion degrade to documented Markdown fallbacks there — the palette, badges
          and divider are the supported README surface.
        </p>
        <Code>{`{
  "schemaVersion": "1.1.0",
  "name": "Midnight Purple",
  "category": "dark",
  "colors": { "background": "#09090B", "primary": "#8B5CF6" },
  "layout": { "composition": "hero-split", "density": "comfortable" },
  "animations": { "preset": "cinematic", "background": "aurora" },
  "typography": { "fontFamily": "Inter", "headingWeight": 700 },
  "components": { "borderRadius": 12, "shadows": true },
  "preview": { "thumbnail": null, "banner": null }
}`}</Code>
        <p>
          Imports never execute code. Scripts and <code>javascript:</code> URLs are rejected, remote
          fetches require HTTPS, resolve DNS to block private networks, re-validate redirects and
          cap documents at 200 KB.
        </p>
        <p>
          <strong>Separation of concerns.</strong> The theme engine and the README generator are
          independent. A theme only supplies presentation (colors, divider, header artwork). Text,
          social links, sections, tech stack, widgets and footer belong to the skin. Applying a
          theme to an existing skin runs through <code>applyThemeToSkinConfig</code> and preserves
          all of that content; a theme&apos;s widget toggles are defaults used only when creating a
          new skin. The renderer consumes <code>SkinConfig</code> alone.
        </p>
        <p>
          <strong>Portable by contract.</strong> The format has a public JSON Schema at{" "}
          <a href="/theme.schema.json" className="text-accent hover:underline">
            /theme.schema.json
          </a>
          , accepts every compatible 1.x document, migrates beta aliases and rejects unknown major
          versions instead of guessing. Every ZIP also contains a JavaScript-free <code>site/</code>{" "}
          demo with <code>.nojekyll</code>, ready to publish on GitHub Pages. The full platform
          frontend is not static yet; see <code>ARCHITECTURE.md</code> for the backend split.
        </p>
      </>
    ),
  },
  {
    id: "publishing",
    title: "Publishing & backups",
    body: (
      <>
        <p>
          Publishing targets the special profile repository <code>username/username</code>. The
          flow is:
        </p>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          <li>Inspect the repository and read the current README plus its blob SHA.</li>
          <li>Generate the new Markdown and compute a line diff.</li>
          <li>Show a confirmation dialog with the exact changes.</li>
          <li>Create the repository if it is missing (with your confirmation).</li>
          <li>Commit via the Contents API using the SHA from step 1.</li>
          <li>Store the previous README as a version and record the deployment.</li>
        </ol>
        <p className="mt-3">
          If the README changed between preview and confirmation, GitHub returns a conflict and
          nothing is overwritten. Every deployment is reversible from{" "}
          <strong>Deployments → Version history</strong>.
        </p>
      </>
    ),
  },
  {
    id: "ai",
    title: "AI profile generator",
    body: (
      <>
        <p>
          The generator calls an OpenAI-compatible chat completions endpoint. It is optional and
          disabled gracefully when no key is configured.
        </p>
        <Code>{`ZAI_API_KEY="..."
ZAI_API_BASE="https://api.z.ai/api/paas/v4"
ZAI_MODEL="glm-4.6"`}</Code>
        <p>
          Requests are authenticated, validated with Zod and rate-limited to five generations per
          minute per user. The generated Markdown is inserted into your README draft for review —
          never published automatically.
        </p>
      </>
    ),
  },
  {
    id: "marketplace",
    title: "Marketplace",
    body: (
      <>
        <p>
          Publish any skin from <strong>My Skins → Share</strong>. Published skins get a public
          page at <code>/s/&lt;slug&gt;</code>, appear in the marketplace and can be installed by
          other users. Liking and install counts are stored in PostgreSQL; installing creates an
          independent copy in your account.
        </p>
      </>
    ),
  },
  {
    id: "languages",
    title: "Languages",
    body: (
      <>
        <p>
          The interface is available in <strong>English, French, Spanish, German, Italian,
          Portuguese, Japanese, Chinese and Arabic</strong>. Translation catalogs are bundled JSON
          files served with the app: no AI service and no translation API is ever called.
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            Change the language from the header selector, the sidebar, or <strong>Settings →
            Language</strong>. The choice is stored in a cookie and in localStorage, and survives a
            reload.
          </li>
          <li>
            The first visit uses your browser&apos;s <code>Accept-Language</code>; unknown languages
            fall back to English. Missing keys also fall back to English instead of breaking a page.
          </li>
          <li>
            Arabic switches the whole interface to right-to-left. Dates, numbers, currencies and
            relative times use the native <code>Intl</code> API for the active locale.
          </li>
          <li>
            Repository names, usernames, skin names, file names and README content are never
            translated: the interface language is independent from the language of your content.
          </li>
          <li>
            Settings shows the translation coverage of every language. Maintainers can run{" "}
            <code>npm run i18n:check</code> to list missing or unused keys and interpolation drift.
          </li>
        </ul>
        <p className="mt-3">
          Public pages use one English URL per page (no <code>/fr</code> duplicates), so no{" "}
          <code>hreflang</code> alternates are emitted; localized marketing routes would require a
          dedicated locale segment.
        </p>
      </>
    ),
  },
  {
    id: "project-health",
    title: "Project Health",
    body: (
      <>
        <p>
          <strong>Developer tools → Project Health</strong> scans a repository for exposed secrets,
          vulnerable dependencies, code quality, performance signals, accessibility, SEO and
          repository hygiene. Every score is computed from checks that actually ran: a category with
          no executed check is shown as <em>not scored</em> instead of a placeholder number.
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            <strong>Static only.</strong> The repository tree and text files are read through the
            GitHub API. Nothing is installed, executed or built, and npm scripts are never run.
          </li>
          <li>
            <strong>Quick scan</strong> covers the manifests, configuration and about 90 files;{" "}
            <strong>Full audit</strong> reads up to ~320 files. Large repositories are truncated and
            the report says so.
          </li>
          <li>
            <strong>Dependencies.</strong> Package versions are sent to{" "}
            <a href="https://osv.dev" target="_blank" rel="noreferrer">
              OSV.dev
            </a>{" "}
            for advisory matching. If the query fails, the dependency category states that
            vulnerabilities were not verified — it is never scored as safe.
          </li>
          <li>
            <strong>Secrets.</strong> Values are masked in the report; the full token, password or
            key is never returned to the browser or stored.
          </li>
          <li>
            <strong>Fixes.</strong> Only additive files are generated (missing <code>.gitignore</code>,{" "}
            <code>SECURITY.md</code>, <code>CONTRIBUTING.md</code>, a CI workflow, a Dependabot config).
            They are committed to a new <code>skin-studio/health-*</code> branch and proposed as a
            pull request; the default branch is never modified and existing files are never
            overwritten.
          </li>
        </ul>
        <p className="mt-3">
          Scanning a private repository requires the <code>repo</code> scope. Core Web Vitals, real
          bundle size, colour contrast and branch protection are listed as skipped checks because
          they need a deployed URL, a build or admin rights.
        </p>
        <p className="mt-3">
          Each scan is stored with the exact commit SHA, so two audits can be compared and the
          report exported as JSON or Markdown. Continuous scheduling and PDF export are not enabled.
        </p>
      </>
    ),
  },
  {
    id: "self-hosting",
    title: "Self-hosting",
    body: (
      <>
        <p>
          Deploy to Vercel (or any Node host) and point <code>DATABASE_URL</code> at PostgreSQL.
          Required environment variables:
        </p>
        <Code>{`APP_URL=https://your-domain.com
DATABASE_URL=postgresql://...
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
AUTH_SECRET=<openssl rand -base64 32>
TOKEN_ENCRYPTION_KEY=<openssl rand -base64 32>`}</Code>
        <p>
          Update the OAuth callback URL to <code>https://your-domain.com/api/auth/github/callback</code>.
          Rotating <code>TOKEN_ENCRYPTION_KEY</code> invalidates stored GitHub tokens — users must
          reconnect.
        </p>
      </>
    ),
  },
  {
    id: "architecture",
    title: "Architecture",
    body: (
      <>
        <ul className="space-y-2">
          <li><strong>Frontend</strong>: Next.js App Router, React 19, TypeScript strict, Tailwind CSS.</li>
          <li><strong>Server</strong>: server actions and route handlers; Zod validation on every mutation.</li>
          <li><strong>Database</strong>: PostgreSQL via Prisma (User, GitHubConnection, Session, Skin, SkinVersion, Deployment, SkinLike).</li>
          <li><strong>GitHub</strong>: REST API through Octokit-compatible calls — Contents API, Repositories API, profile endpoint.</li>
          <li><strong>Auth</strong>: GitHub OAuth with PKCE, opaque database sessions in httpOnly cookies.</li>
        </ul>
      </>
    ),
  },
  {
    id: "privacy",
    title: "Privacy",
    body: (
      <>
        <p>
          We store the minimum needed to run the product: your public GitHub profile fields, your
          encrypted access token, skins and deployment metadata. Access tokens are never logged,
          never returned by an API response and never included in a client bundle.
        </p>
        <p>
          Deleting a skin removes its versions and detaches its deployments. Disconnecting GitHub
          deletes the stored token immediately.
        </p>
      </>
    ),
  },
  {
    id: "license",
    title: "License",
    body: (
      <>
        <p>
          GitSkin is released under the MIT license. You may use, modify and distribute
          it, including commercially, as long as the copyright notice is preserved. GitHub and the
          GitHub logo are trademarks of GitHub, Inc.; this project is not affiliated with GitHub.
        </p>
      </>
    ),
  },
];

function Code({ children }: { children: string }) {
  return (
    <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-[#0B0B0E] p-4 text-[12.5px] leading-relaxed text-[#D4D4D8]">
      <code>{children}</code>
    </pre>
  );
}

export default async function DocsPage() {
  const user = await getCurrentUser();

  return (
    <div>
      <JsonLd
        data={buildTechArticle(
          {
            headline: "GitSkin documentation — setup, OAuth and self-hosting",
            description: DOCS_DESCRIPTION,
            path: "/docs",
          },
          getSiteUrl(),
        )}
      />
      <SiteHeader username={user?.username} />
      <main id="main" lang="en" className="container-page py-14">
        <div className="max-w-2xl">
          <Badge variant="accent">Documentation</Badge>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight">Build, preview, publish.</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Everything you need to run GitSkin locally, connect GitHub OAuth and
            understand how publishing works.
          </p>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-[230px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-24 lg:h-fit">
            <p className="text-xs font-medium uppercase tracking-wider text-[#7A7A85]">On this page</p>
            <nav className="mt-3 space-y-1 border-l border-border">
              {sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="block border-l-2 border-transparent px-3 py-1.5 text-sm text-muted transition hover:border-accent hover:text-foreground"
                >
                  {section.title}
                </a>
              ))}
            </nav>
            <div className="mt-6 rounded-xl border border-border bg-card p-4">
              <p className="text-xs text-muted">Need a skin first?</p>
              <Link
                href="/#templates"
                className="mt-2 inline-block text-sm text-accent hover:underline"
              >
                Explore templates →
              </Link>
            </div>
          </aside>

          <div className="max-w-3xl space-y-12">
            {sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-24">
                <h2 className="text-xl font-semibold tracking-tight">{section.title}</h2>
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted [&_code]:rounded [&_code]:bg-white/[0.06] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[12px] [&_code]:text-[#D4D4D8] [&_a]:text-accent [&_a:hover]:underline [&_li]:marker:text-[#52525B] [&_strong]:text-foreground [&_pre_code]:bg-transparent [&_pre_code]:p-0">
                  {section.body}
                </div>
              </section>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
