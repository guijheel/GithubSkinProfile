import { THEME_SITE_CSP } from "@/lib/csp";
import { animationClasses, buildAnimationCss, resolveAnimations } from "@/lib/themes/animations";
import { compositionEntry } from "@/lib/themes/catalog";
import { buildLayoutCss } from "@/lib/themes/layout";
import { categoryLabel, isLightTheme, isSafeHttpsUrl, type ThemeDocument } from "@/lib/themes/schema";

export type ThemeSiteMeta = {
  name: string;
  description: string;
  author: string;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

/** Banner images go inside a CSS url(); refuse anything but a plain https URL. */
function bannerImageUrl(value: string) {
  if (!value || !isSafeHttpsUrl(value)) return "";
  // url.href percent-encodes quotes and spaces, so the CSS url("...") string
  // cannot be closed early by a crafted path.
  return escapeHtml(new URL(value).href).replace(/[()]/g, (character) =>
    character === "(" ? "%28" : "%29",
  );
}

const DEMO = {
  name: "Demo developer",
  handle: "octocat",
  bio: "Full-stack engineer · Open source · Building tools for developers",
  avatar: "GS",
  stats: [
    ["42", "repositories"],
    ["1.2k", "followers"],
    ["380", "stars earned"],
  ] as const,
  languages: [
    ["TypeScript", 62],
    ["Rust", 24],
    ["CSS", 14],
  ] as const,
};

/**
 * Builds a dependency-free static theme page. The markup and the CSS both
 * depend on the theme composition, so two themes are never the same page with
 * different colors. The output contains no JavaScript at all.
 */
export function buildThemeSite(document: ThemeDocument, meta: ThemeSiteMeta) {
  const colors = document.colors;
  const radius = document.components.borderRadius;
  const font = document.typography.fontFamily;
  const name = escapeHtml(meta.name);
  const description = escapeHtml(
    meta.description || document.description || "A GitHub profile theme.",
  );
  const category = escapeHtml(categoryLabel(document.category));
  const license = escapeHtml(document.license);
  const version = escapeHtml(document.version);
  const author = escapeHtml(meta.author || document.author);
  const composition = compositionEntry(document.layout.composition);
  const animations = resolveAnimations(document);
  const classes = animationClasses(animations);
  const light = isLightTheme(document);

  const identity = `
        <div class="identity">
          <div class="avatar" aria-hidden="true">${DEMO.avatar}</div>
          <p class="eyebrow">${category} · v${version}</p>
          <h1 class="title">${name}</h1>
          <p class="lead">${description}</p>
          <p class="subtle">${escapeHtml(DEMO.name)} · @${DEMO.handle}</p>
          <div class="chips">
            <span class="chip primary">${category}</span>
            <span class="chip">${license}</span>
            <span class="chip">${escapeHtml(composition.label)}</span>
            <span class="chip">by ${author}</span>
          </div>
        </div>`;

  const statsBlock = `
        <div class="stats">
          ${DEMO.stats
            .map(
              ([value, label]) =>
                `<div class="stat"><strong>${value}</strong><span>${escapeHtml(label)}</span></div>`,
            )
            .join("")}
        </div>`;

  const aboutCard = `
      <section class="card about">
        <h2>About me</h2>
        <p class="subtle">${escapeHtml(DEMO.bio)}</p>
        <p>I design and ship developer tools, interfaces and open-source libraries.</p>
      </section>`;

  const languagesCard = `
      <section class="card">
        <h2>Top languages</h2>
        <div class="bars">
          ${DEMO.languages
            .map(
              ([label, value]) => `
          <div>
            <div class="bar-head"><span>${label}</span><span>${value}%</span></div>
            <div class="bar"><i style="width:${value}%"></i></div>
          </div>`,
            )
            .join("")}
        </div>
      </section>`;

  const paletteCard = `
      <section class="card">
        <h2>Palette</h2>
        <p class="subtle">Design tokens from theme.json</p>
        <div class="palette">
          ${(
            [
              ["Background", colors.background],
              ["Surface", colors.surface],
              ["Primary", colors.primary],
              ["Secondary", colors.secondary],
              ["Accent", colors.accent],
              ["Text", colors.text],
              ["Border", colors.border],
            ] as const
          )
            .map(
              ([label, value]) =>
                `<div class="swatch"><i style="background:${value}"></i><span>${escapeHtml(label)} ${value}</span></div>`,
            )
            .join("")}
        </div>
      </section>`;

  const animationCard = `
      <section class="card">
        <h2>Animations</h2>
        <p class="subtle">Resolved from the theme's animation pack</p>
        <div class="chips">
          <span class="chip primary">${escapeHtml(animations.preset)}</span>
          ${animations.effects
            .map((effect) => `<span class="chip">${escapeHtml(effect)}</span>`)
            .join("")}
          ${
            animations.background === "none"
              ? ""
              : `<span class="chip">${escapeHtml(animations.background)}</span>`
          }
          ${
            animations.active
              ? ""
              : `<span class="chip">static · prefers-reduced-motion respected</span>`
          }
        </div>
      </section>`;

  const nav = `
        <nav aria-label="Sections">
          <a href="#about">About</a>
          <a href="#languages">Languages</a>
          <a href="#palette">Palette</a>
        </nav>`;

  const footer = `
    <footer>
      <span>${name} · ${license} · schema ${escapeHtml(document.schemaVersion)}</span>
      <a class="button" href="theme.json" download>Download theme.json</a>
    </footer>`;

  const bannerStyle = document.components.gradients
    ? `linear-gradient(115deg, ${colors.gradientFrom}, ${colors.gradientTo})`
    : colors.primary;

  const bannerMarkup = `
      <div class="banner ${classes.enter}" role="img" aria-label="${name} banner" style="background:${bannerStyle}">
        <span>${escapeHtml(category)}</span>
      </div>`;

  const bannerImage = bannerImageUrl(document.banner.imageUrl);
  const animatedBannerMarkup = document.banner.variant === "image" && bannerImage
    ? `<div class="banner ${classes.enter}" role="img" aria-label="${name} banner" style="background:linear-gradient(${colors.background}CC, ${colors.background}CC), url(&quot;${bannerImage}&quot;) center/cover"></div>`
    : bannerMarkup;

  const bannerSection =
    document.banner.variant === "minimal" ? "" : animatedBannerMarkup;

  const page = (() => {
    switch (document.layout.composition) {
      case "poster":
        return `
    <div class="poster">
      ${bannerSection.replace('class="banner ', 'class="banner poster-banner ')}
      <header class="hero" data-timeline="hero">
        ${identity}
      </header>
      <section class="cards ${classes.stagger}" data-timeline="cards">
        ${aboutCard}
        ${languagesCard}
        ${paletteCard}
        ${animationCard}
      </section>
      <div data-timeline="stats">${statsBlock}</div>
    </div>`;

      case "magazine":
        return `
    <div class="magazine">
      ${bannerSection}
      <header class="hero ${classes.enter}" data-timeline="hero">
        <div>
          ${identity}
        </div>
        <aside class="mag-aside" data-timeline="stats">
          <h2>At a glance</h2>
          <dl>
            ${DEMO.stats.map(([value, label]) => `<div><dt>${escapeHtml(label)}</dt><dd>${value}</dd></div>`).join("")}
          </dl>
        </aside>
      </header>
      <section class="cards" data-timeline="cards">
        ${aboutCard}
        ${languagesCard}
        ${paletteCard}
        ${animationCard}
      </section>
      ${footer}
    </div>`;

      case "bento":
        return `
    <div class="bento" data-timeline="cards">
      <section class="card tile-hero gss-enter" data-timeline="hero">
        ${identity}
      </section>
      <section class="card tile-profile" data-timeline="profile">
        <div>
          <h2>Profile</h2>
          <p class="subtle">${escapeHtml(DEMO.bio)}</p>
        </div>
        <div class="chips">
          <span class="chip primary">TypeScript</span>
          <span class="chip">Rust</span>
          <span class="chip">CSS</span>
        </div>
      </section>
      <section class="card tile-stats" data-timeline="stats">
        ${statsBlock}
      </section>
      <section class="card tile-about">${aboutCard.replace('<section class="card about">', '<div class="card-inner">').replace("</section>", "</div>")}</section>
      <section class="card tile-langs">${languagesCard.replace('<section class="card">', '<div class="card-inner">').replace("</section>", "</div>")}</section>
      <section class="card tile-palette">${paletteCard.replace('<section class="card">', '<div class="card-inner">').replace("</section>", "</div>")}</section>
    </div>
    ${footer}`;

      case "terminal":
        return `
    <div class="terminal-window ${classes.enter}" data-timeline="hero">
      <div class="terminal-bar"><i></i><i></i><i></i> <span>${escapeHtml(DEMO.handle)}@github: ~/profile</span></div>
      <div class="terminal-body">
        <p class="prompt">whoami</p>
        <p>${escapeHtml(DEMO.name)} · ${escapeHtml(DEMO.bio)}</p>
        <p class="prompt">cat theme.json | jq '.name'</p>
        <h1 class="title">${name}</h1>
        <p class="lead">${description}</p>
        <p class="prompt">stats --all</p>
        ${statsBlock}
        <hr>
        <div data-timeline="cards">
          ${aboutCard}
          ${languagesCard}
          ${paletteCard}
          ${animationCard}
        </div>
        <p class="prompt">echo done<span class="caret">▌</span></p>
      </div>
    </div>
    ${footer}`;

      case "hud":
        return `
    <div class="hud">
      <section class="panel gss-enter" data-timeline="hero">
        ${identity}
        <div class="readout" data-timeline="stats">
          ${DEMO.stats.map(([value, label]) => `<div><span>${escapeHtml(label)}</span><strong>${value}</strong></div>`).join("")}
        </div>
      </section>
      <div class="hud-grid" data-timeline="cards">
        ${aboutCard}
        ${languagesCard}
        ${paletteCard}
        ${animationCard}
      </div>
    </div>
    ${footer}`;

      case "timeline":
        return `
    <header class="hero ${classes.enter}" data-timeline="hero">
      ${identity}
      <div data-timeline="stats">${statsBlock}</div>
    </header>
    <div class="timeline-rail" data-timeline="cards">
      <section class="timeline-node">
        <p class="node-index">01 · ABOUT</p>
        <h2>About me</h2>
        <p class="subtle">${escapeHtml(DEMO.bio)}</p>
      </section>
      <section class="timeline-node">
        <p class="node-index">02 · LANGUAGES</p>
        <h2>Top languages</h2>
        <div class="bars">
          ${DEMO.languages
            .map(
              ([label, value]) =>
                `<div><div class="bar-head"><span>${label}</span><span>${value}%</span></div><div class="bar"><i style="width:${value}%"></i></div></div>`,
            )
            .join("")}
        </div>
      </section>
      <section class="timeline-node">
        <p class="node-index">03 · PALETTE</p>
        <h2>Palette</h2>
        <div class="palette">
          ${[colors.background, colors.primary, colors.secondary, colors.accent, colors.text]
            .map((value) => `<div class="swatch"><i style="background:${value}"></i><span>${value}</span></div>`)
            .join("")}
        </div>
      </section>
      <section class="timeline-node">
        <p class="node-index">04 · ANIMATIONS</p>
        <h2>Motion</h2>
        <div class="chips">
          <span class="chip primary">${escapeHtml(animations.preset)}</span>
          ${animations.effects.map((effect) => `<span class="chip">${escapeHtml(effect)}</span>`).join("")}
        </div>
      </section>
    </div>
    ${footer}`;

      case "sidebar":
        return `
    <div class="sidebar-layout">
      <aside class="sidebar-rail gss-enter" data-timeline="profile">
        <div class="identity">
          <div class="avatar" aria-hidden="true">${DEMO.avatar}</div>
          <h1 class="title">${name}</h1>
          <p class="subtle">@${DEMO.handle}</p>
        </div>
        ${nav}
        <div class="chips">
          <span class="chip primary">${category}</span>
          <span class="chip">${license}</span>
        </div>
      </aside>
      <div class="sidebar-content" data-timeline="cards">
        <header class="hero" data-timeline="hero">
          <p class="eyebrow">${escapeHtml(composition.label)}</p>
          <p class="lead">${description}</p>
          ${statsBlock}
        </header>
        ${aboutCard}
        ${languagesCard}
        ${paletteCard}
        ${animationCard}
        ${footer}
      </div>
    </div>`;

      case "stack":
        return `
    <header class="hero gss-enter" data-timeline="hero">
      ${identity}
      ${statsBlock}
    </header>
    <div class="stack" data-timeline="cards">
      <section class="band">
        <div class="band-index">01</div>
        <div class="band-body">${aboutCard.replace('<section class="card about">', '<div class="card about">').replace("</section>", "</div>")}</div>
      </section>
      <section class="band">
        <div class="band-index">02</div>
        <div class="band-body">${languagesCard}</div>
      </section>
      <section class="band">
        <div class="band-index">03</div>
        <div class="band-body">${paletteCard}</div>
      </section>
      <section class="band">
        <div class="band-index">04</div>
        <div class="band-body">${animationCard}</div>
      </section>
    </div>
    ${footer}`;

      case "canvas":
        return `
    <div class="canvas">
      <header class="card float-hero gss-enter" data-timeline="hero">
        ${identity}
      </header>
      <section class="card float-profile" data-timeline="profile">
        <h2>Profile</h2>
        <p class="subtle">${escapeHtml(DEMO.bio)}</p>
        <div class="chips"><span class="chip primary">${category}</span><span class="chip">${license}</span></div>
      </section>
      <section class="card float-stats" data-timeline="stats">${statsBlock}</section>
      <section class="card float-langs">${languagesCard.replace('<section class="card">', '<div>').replace("</section>", "</div>")}</section>
      <section class="card float-about">${aboutCard.replace('<section class="card about">', '<div>').replace("</section>", "</div>")}</section>
      <section class="card float-palette">${paletteCard.replace('<section class="card">', '<div>').replace("</section>", "</div>")}</section>
    </div>
    ${footer}`;

      case "cyber-city":
        return `
    <div class="cyber">
      <div class="cyber-scene" aria-hidden="true">
        <div class="cyber-sky"></div>
        <div class="cyber-buildings">
          <i style="--h:42%"></i><i style="--h:66%"></i><i style="--h:52%"></i>
          <i style="--h:84%"></i><i style="--h:58%"></i><i style="--h:72%"></i>
          <i style="--h:46%"></i><i style="--h:78%"></i><i style="--h:54%"></i>
        </div>
        <div class="cyber-rain"></div>
        <div class="cyber-glow"></div>
      </div>
      <section class="cyber-panel ${classes.enter}" data-timeline="hero">
        ${identity}
        <div data-timeline="stats">${statsBlock}</div>
      </section>
      <div class="cyber-grid" data-timeline="cards">
        ${aboutCard}
        ${languagesCard}
        ${paletteCard}
        ${animationCard}
      </div>
      ${footer}
    </div>`;

      case "orbit":
        return `
    <div class="orbit">
      <div class="orbit-scene" aria-hidden="true">
        <div class="orbit-stars"></div>
        <div class="orbit-ring ring-b"><i class="planet planet-b"></i></div>
        <div class="orbit-ring ring-a"><i class="planet"></i></div>
        <div class="orbit-core"></div>
      </div>
      <header class="orbit-hero ${classes.enter}" data-timeline="hero">
        ${identity}
        <div data-timeline="stats">${statsBlock}</div>
      </header>
      <div class="orbit-grid" data-timeline="cards">
        ${aboutCard}
        ${languagesCard}
        ${paletteCard}
        ${animationCard}
      </div>
      ${footer}
    </div>`;

      case "glass-depth":
        return `
    <div class="glass">
      <i class="glass-orb orb-a" aria-hidden="true"></i>
      <i class="glass-orb orb-b" aria-hidden="true"></i>
      <div class="glass-stage">
        <header class="glass-hero ${classes.enter}" data-timeline="hero">
          ${identity}
        </header>
        <div class="glass-ribbon" data-timeline="stats">${statsBlock}</div>
      </div>
      <div class="glass-grid" data-timeline="cards">
        ${aboutCard}
        ${languagesCard}
        ${paletteCard}
        ${animationCard}
      </div>
      ${footer}
    </div>`;

      case "chrome":
        return `
    <div class="chrome">
      <div class="chrome-stage" aria-hidden="true">
        <div class="chrome-ring"></div>
        <div class="chrome-blob"></div>
      </div>
      <header class="chrome-hero ${classes.enter}" data-timeline="hero">
        ${identity}
        <div data-timeline="stats">${statsBlock}</div>
      </header>
      <div class="chrome-grid" data-timeline="cards">
        ${aboutCard}
        ${languagesCard}
        ${paletteCard}
        ${animationCard}
      </div>
      ${footer}
    </div>`;

      case "island":
        return `
    <div class="island">
      <div class="island-scene" aria-hidden="true">
        <div class="island-sun"></div>
        <div class="island-cloud cloud-a"></div>
        <div class="island-cloud cloud-b"></div>
        <div class="island-land">
          <i class="island-tree tree-a"></i>
          <i class="island-tree tree-b"></i>
          <i class="island-tree tree-c"></i>
          <div class="island-water"></div>
        </div>
      </div>
      <header class="island-hero ${classes.enter}" data-timeline="hero">
        ${identity}
        <div data-timeline="stats">${statsBlock}</div>
      </header>
      <div class="island-grid" data-timeline="cards">
        ${aboutCard}
        ${languagesCard}
        ${paletteCard}
        ${animationCard}
      </div>
      ${footer}
    </div>`;

      default:
        return `
    ${bannerSection}
    <header class="hero gss-enter" data-timeline="hero">
      <div class="hero-split">
        ${identity}
        <div class="split-aside" data-timeline="stats">
          ${statsBlock}
          <div class="chips">
            <span class="chip">${escapeHtml(animations.preset)} motion</span>
            <span class="chip">${escapeHtml(composition.label)}</span>
          </div>
        </div>
      </div>
    </header>
    <div class="cards" data-timeline="cards">
      ${aboutCard}
      ${languagesCard}
      ${paletteCard}
      ${animationCard}
    </div>
    ${footer}`;
    }
  })();

  const bodyClasses = [
    classes.effects,
    classes.background,
    classes.timeline,
    animations.trigger === "scroll" ? "gss-scroll" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const css = `:root {
  color-scheme: ${light ? "light" : "dark"};
  --bg: ${colors.background};
  --surface: ${colors.surface};
  --card: ${colors.card};
  --primary: ${colors.primary};
  --secondary: ${colors.secondary};
  --accent: ${colors.accent};
  --text: ${colors.text};
  --muted: ${colors.muted};
  --border: ${colors.border};
  --badge: ${colors.badge};
  --link: ${colors.link};
  --radius: ${radius}px;
  --font: "${font}", Inter, system-ui, sans-serif;
  --shadow: ${document.components.shadows ? "0 24px 80px rgba(0,0,0,.35)" : "none"};
}
* { box-sizing: border-box; }
html { background: var(--bg); scroll-behavior: smooth; }
body {
  margin: 0;
  min-height: 100vh;
  color: var(--text);
  font-family: var(--font);
  font-size: ${document.typography.bodySize}px;
  line-height: ${document.typography.lineHeight};
  background:
    radial-gradient(circle at 15% 0%, color-mix(in srgb, var(--primary) 22%, transparent), transparent 38%),
    radial-gradient(circle at 85% 10%, color-mix(in srgb, var(--secondary) 16%, transparent), transparent 42%),
    var(--bg);
  overflow-x: hidden;
}
body > * { position: relative; z-index: 1; }
a { color: var(--link); }
.wrap { margin: 0 auto; padding: clamp(24px, 5vw, 56px) clamp(14px, 3vw, 24px) 72px; }
header.hero {
  padding: var(--pad);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: linear-gradient(135deg, var(--surface), var(--bg));
  box-shadow: var(--shadow);
}
.eyebrow {
  color: var(--accent);
  font-size: 11px;
  letter-spacing: .18em;
  text-transform: uppercase;
  font-weight: 700;
  margin: 0;
}
.title { margin: 10px 0 8px; font-size: ${document.typography.headingSize}px; font-weight: ${document.typography.headingWeight}; line-height: 1.08; letter-spacing: ${document.typography.letterSpacing}px; }
.lead { max-width: 620px; margin: 0; color: var(--muted); font-size: 16px; }
.subtle { color: var(--muted); font-size: 12px; margin: 6px 0 0; }
.identity { text-align: var(--align, left); }
.chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
.chip {
  padding: 5px 10px;
  border: 1px solid var(--border);
  border-radius: 999px;
  color: var(--muted);
  font-size: 11px;
}
.chip.primary { border-color: color-mix(in srgb, var(--primary) 50%, transparent); color: var(--primary); }
.banner {
  display: grid;
  place-items: center;
  height: ${document.banner.height}px;
  margin-bottom: var(--gap);
  border-radius: var(--radius);
  color: ${colors.buttonText};
  font-weight: 700;
  letter-spacing: .2em;
  text-transform: uppercase;
  font-size: 12px;
  box-shadow: var(--shadow);
}
.card {
  margin-top: var(--gap);
  padding: var(--pad);
  border: ${document.components.borders ? `${document.components.borderWidth}px` : "0"} solid var(--border);
  border-radius: var(--radius);
  background: ${document.components.cards === "glass" ? "color-mix(in srgb, var(--card) 72%, transparent)" : "var(--card)"};
  backdrop-filter: ${document.components.cards === "glass" ? "blur(18px)" : "none"};
  box-shadow: ${document.components.cards === "elevated" ? "var(--shadow)" : "none"};
}
.card-inner { display: contents; }
h2 { margin: 0 0 4px; font-size: 18px; }
.cards { margin-top: var(--gap); }
.profile { display: flex; align-items: center; gap: 16px; }
.avatar {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  flex: none;
  margin-bottom: 14px;
  border-radius: ${Math.min(radius + 8, 32)}px;
  background: linear-gradient(135deg, var(--primary), var(--secondary));
  color: ${colors.buttonText};
  font-weight: 700;
  font-size: 20px;
}
.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 18px; }
.stat { padding: 14px; border: 1px solid var(--border); border-radius: var(--radius); text-align: center; }
.stat strong { display: block; font-size: 20px; }
.stat span { color: var(--muted); font-size: 11px; }
.bars { display: grid; gap: 12px; margin-top: 14px; }
.bar-head { display: flex; justify-content: space-between; font-size: 12px; color: var(--muted); }
.bar { height: 7px; margin-top: 5px; border-radius: 99px; background: color-mix(in srgb, var(--border) 70%, transparent); overflow: hidden; }
.bar i { display: block; height: 100%; border-radius: inherit; background: var(--primary); }
.palette { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; margin-top: 14px; }
.swatch { border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; }
.swatch i { display: block; height: 42px; }
.swatch span { display: block; padding: 7px 9px; color: var(--muted); font-size: 10px; font-family: ui-monospace, monospace; }
footer { margin-top: 28px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; color: var(--muted); font-size: 11px; }
.button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 14px;
  border-radius: ${Math.max(6, radius - 4)}px;
  background: var(--primary);
  color: ${colors.buttonText};
  text-decoration: none;
  font-weight: 600;
  font-size: 12px;
}
.caret { display: inline-block; margin-left: 2px; animation: gss-blink 1s step-end infinite; }
@keyframes gss-blink { 50% { opacity: 0; } }
@media (max-width: 640px) {
  .stats { grid-template-columns: 1fr; }
  footer { flex-direction: column; align-items: flex-start; }
  .wrap { padding: 22px 14px 48px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
${buildLayoutCss(document)}
${buildAnimationCss(animations)}`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta http-equiv="Content-Security-Policy" content="${THEME_SITE_CSP}">
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark light">
  <title>${name} — GitHub Skin Studio theme</title>
  <meta name="description" content="${description}">
  <meta property="og:title" content="${name}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="website">
  <link rel="stylesheet" href="styles.css">
</head>
<body class="${bodyClasses}">
  <main class="wrap">
    ${page}
  </main>
</body>
</html>
`;

  // Self-contained document used by in-app previews (iframe srcdoc). The zip
  // still ships index.html + styles.css so the CSS stays cacheable on Pages.
  const standalone = html.replace(
    '<link rel="stylesheet" href="styles.css">',
    `<style>\n${css}\n</style>`,
  );

  return { html, css, standalone };
}
