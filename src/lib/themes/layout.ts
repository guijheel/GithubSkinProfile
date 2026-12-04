import { compositionEntry, type ThemeComposition } from "@/lib/themes/catalog";
import type { ThemeDocument } from "@/lib/themes/schema";

/**
 * Composition layer: each theme picks a structure and the site renderer emits
 * different markup and different CSS for it. Colors never change the structure,
 * so two themes with the same palette but different compositions still look
 * like two different products.
 */

const COMPOSITION_CSS: Record<ThemeComposition, string> = {
  "hero-split": `
.hero-split { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr); gap: var(--gap); align-items: stretch; }
.hero-split .identity { text-align: left; }
.hero-split .identity .avatar { margin: 0 0 18px; }
.hero-split .split-aside { display: grid; align-content: center; gap: 14px; }
@media (max-width: 820px) { .hero-split { grid-template-columns: 1fr; } }
`,

  poster: `
body { display: flex; flex-direction: column; }
.poster-banner { height: clamp(220px, 38vh, 420px); width: 100%; border: 0; border-bottom: 1px solid var(--border); border-radius: 0; display: grid; place-items: center; overflow: hidden; }
.poster-banner .title { font-size: clamp(40px, 8vw, 92px); letter-spacing: -0.04em; text-transform: uppercase; text-align: center; padding: 0 24px; }
.poster .hero { border: 0; background: transparent; box-shadow: none; text-align: center; padding-top: clamp(24px, 5vw, 56px); }
.poster .identity { justify-content: center; text-align: center; }
.poster .identity .avatar { margin: 0 auto 18px; }
.poster .cards { display: grid; gap: var(--gap); grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }
.poster .lead { margin-left: auto; margin-right: auto; }
.poster .chips { justify-content: center; }
`,

  magazine: `
.magazine .hero { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: calc(var(--gap) * 1.5); }
.magazine .title { font-size: clamp(38px, 6vw, 72px); line-height: 0.98; }
.magazine .title::first-letter { float: left; font-size: 3.4em; line-height: 0.78; padding: 6px 12px 0 0; color: var(--primary); }
.magazine .mag-aside { border-left: 1px solid var(--border); padding-left: var(--gap); }
.magazine .mag-aside h2 { font-size: 12px; letter-spacing: 0.2em; text-transform: uppercase; color: var(--muted); }
.magazine .mag-aside dl { margin: 0; display: grid; gap: 10px; }
.magazine .mag-aside dt { color: var(--muted); font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; }
.magazine .mag-aside dd { margin: 2px 0 0; font-size: 14px; }
.magazine .cards { column-count: 2; column-gap: var(--gap); }
.magazine .card { break-inside: avoid; display: inline-block; width: 100%; }
@media (max-width: 860px) {
  .magazine .hero { grid-template-columns: 1fr; }
  .magazine .mag-aside { border-left: 0; border-top: 1px solid var(--border); padding-left: 0; padding-top: var(--gap); }
  .magazine .cards { column-count: 1; }
}
`,

  bento: `
.bento {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  grid-auto-rows: minmax(120px, auto);
  gap: var(--gap);
}
.bento > .card { margin: 0; display: flex; flex-direction: column; justify-content: space-between; }
.bento .tile-hero { grid-column: span 6; }
.bento .tile-profile { grid-column: span 4; }
.bento .tile-stats { grid-column: span 2; display: grid; gap: 8px; }
.bento .tile-about { grid-column: span 3; }
.bento .tile-langs { grid-column: span 3; }
.bento .tile-palette { grid-column: span 6; }
.bento .stat { text-align: left; padding: 10px; }
.bento .stat strong { font-size: 22px; }
@media (max-width: 860px) {
  .bento { grid-template-columns: 1fr; }
  .bento > .card, .bento .tile-hero, .bento .tile-profile, .bento .tile-stats,
  .bento .tile-about, .bento .tile-langs, .bento .tile-palette { grid-column: span 1; }
}
`,

  terminal: `
.terminal-window {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  background: color-mix(in srgb, var(--surface) 92%, #000);
  box-shadow: var(--shadow);
}
.terminal-bar { display: flex; align-items: center; gap: 6px; padding: 10px 14px; border-bottom: 1px solid var(--border); font-size: 11px; color: var(--muted); }
.terminal-bar i { width: 9px; height: 9px; border-radius: 50%; background: var(--border); display: inline-block; }
.terminal-body { padding: calc(var(--gap) * 1.1); font-family: ui-monospace, "JetBrains Mono", monospace; }
.terminal-body .prompt { color: var(--accent); }
.terminal-body .prompt::before { content: "$ "; opacity: 0.6; }
.terminal-body .title { font-size: clamp(26px, 4vw, 44px); letter-spacing: -0.02em; }
.terminal-body .title::before { content: "~/profile $ "; font-size: 0.42em; color: var(--muted); vertical-align: middle; letter-spacing: 0; }
.terminal-body .lead { font-size: 13px; }
.terminal-body .card { background: transparent; border-style: dashed; }
.terminal-body hr { background: var(--border); }
.terminal-grid { display: grid; gap: var(--gap); }
`,

  hud: `
.hud .panel { position: relative; border: 1px solid var(--border); border-radius: var(--radius); padding: var(--gap); background: color-mix(in srgb, var(--card) 88%, transparent); }
.hud .panel::before, .hud .panel::after { content: ""; position: absolute; width: 14px; height: 14px; border: 1px solid var(--primary); }
.hud .panel::before { top: -1px; left: -1px; border-right: 0; border-bottom: 0; }
.hud .panel::after { bottom: -1px; right: -1px; border-left: 0; border-top: 0; }
.hud .readout { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; }
.hud .readout div { border: 1px dashed var(--border); padding: 10px 12px; }
.hud .readout span { display: block; font-size: 10px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--muted); }
.hud .readout strong { font-size: 20px; font-family: ui-monospace, monospace; color: var(--accent); }
.hud .title { font-family: ui-monospace, "JetBrains Mono", monospace; text-transform: uppercase; letter-spacing: 0.06em; }
.hud .hud-grid { display: grid; gap: var(--gap); grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
`,

  timeline: `
.timeline-rail { position: relative; margin-top: var(--gap); padding-left: 30px; }
.timeline-rail::before { content: ""; position: absolute; left: 9px; top: 4px; bottom: 4px; width: 1px; background: var(--border); }
.timeline-node { position: relative; margin-bottom: var(--gap); }
.timeline-node::before {
  content: ""; position: absolute; left: -26px; top: 6px; width: 11px; height: 11px;
  border-radius: 50%; background: var(--background); border: 2px solid var(--primary);
}
.timeline-node .node-index { font-family: ui-monospace, monospace; font-size: 11px; color: var(--accent); letter-spacing: 0.2em; }
.timeline-node h2 { margin: 2px 0 6px; }
`,

  sidebar: `
.sidebar-layout { display: grid; grid-template-columns: 280px minmax(0, 1fr); gap: calc(var(--gap) * 1.4); align-items: start; }
.sidebar-rail { position: sticky; top: 24px; border: 1px solid var(--border); border-radius: var(--radius); padding: var(--gap); background: var(--card); box-shadow: var(--shadow); }
.sidebar-rail .avatar { margin: 0 auto 16px; }
.sidebar-rail .identity { text-align: center; }
.sidebar-rail nav { margin-top: 18px; display: grid; gap: 6px; font-size: 12px; }
.sidebar-rail nav a { color: var(--muted); text-decoration: none; border-left: 2px solid transparent; padding-left: 8px; }
.sidebar-rail nav a:hover { color: var(--text); border-color: var(--primary); }
.sidebar-content .card { margin-top: var(--gap); }
@media (max-width: 900px) {
  .sidebar-layout { grid-template-columns: 1fr; }
  .sidebar-rail { position: static; }
}
`,

  stack: `
.stack .hero { border-left: 6px solid var(--primary); border-radius: 0 var(--radius) var(--radius) 0; }
.stack .band { display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: var(--gap); align-items: start; border-top: 1px solid var(--border); padding: calc(var(--gap) * 0.9) 0; }
.stack .band:last-child { border-bottom: 1px solid var(--border); }
.stack .band-index { font-family: ui-monospace, monospace; font-size: 28px; font-weight: 700; color: color-mix(in srgb, var(--primary) 55%, var(--muted)); line-height: 1; }
.stack .band-body .card { margin: 0; border: 0; background: transparent; padding: 0; box-shadow: none; }
.stack .stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
@media (max-width: 700px) { .stack .band { grid-template-columns: 1fr; } .stack .band-index { font-size: 18px; } }
`,

  canvas: `
.canvas { position: relative; display: grid; grid-template-columns: repeat(12, 1fr); gap: var(--gap); }
.canvas .card { margin: 0; }
.canvas .float-hero { grid-column: 1 / span 8; transform: translateY(0); }
.canvas .float-profile { grid-column: 9 / span 4; align-self: start; }
.canvas .float-stats { grid-column: 1 / span 5; }
.canvas .float-langs { grid-column: 6 / span 7; }
.canvas .float-about { grid-column: 2 / span 6; }
.canvas .float-palette { grid-column: 8 / span 5; }
.canvas .stats { grid-template-columns: repeat(3, 1fr); }
@media (max-width: 900px) {
  .canvas { grid-template-columns: 1fr; }
  .canvas .card, .canvas .float-hero, .canvas .float-profile, .canvas .float-stats,
  .canvas .float-langs, .canvas .float-about, .canvas .float-palette { grid-column: span 1; }
}
`,

  "cyber-city": `
.cyber { position: relative; }
.cyber-scene {
  position: relative; height: clamp(220px, 34vw, 360px); margin-bottom: calc(var(--gap) * 1.1);
  overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius);
  background: linear-gradient(180deg, color-mix(in srgb, var(--background) 82%, #000), color-mix(in srgb, var(--primary) 24%, #05010F));
  perspective: 900px; box-shadow: var(--shadow);
}
.cyber-sky { position: absolute; inset: 0; background:
  radial-gradient(circle at 22% 18%, color-mix(in srgb, var(--accent) 42%, transparent), transparent 34%),
  radial-gradient(circle at 78% 24%, color-mix(in srgb, var(--secondary) 38%, transparent), transparent 38%); }
.cyber-buildings {
  position: absolute; inset: 28% -12% -34%; display: flex; align-items: flex-end; gap: 7px;
  transform-style: preserve-3d; transform: rotateX(56deg) rotateZ(-38deg);
}
.cyber-buildings i {
  position: relative; flex: 1; height: var(--h, 50%);
  background: linear-gradient(180deg, color-mix(in srgb, var(--card) 86%, #000), color-mix(in srgb, var(--primary) 16%, #05010F));
  border: 1px solid color-mix(in srgb, var(--primary) 34%, transparent);
  box-shadow: inset 0 0 18px color-mix(in srgb, var(--primary) 18%, transparent);
}
.cyber-buildings i::before {
  content: ""; position: absolute; inset: 8%; opacity: .62;
  background:
    repeating-linear-gradient(0deg, transparent 0 7px, color-mix(in srgb, var(--accent) 55%, transparent) 7px 9px),
    repeating-linear-gradient(90deg, transparent 0 6px, color-mix(in srgb, var(--secondary) 42%, transparent) 6px 8px);
}
.cyber-buildings i::after {
  content: ""; position: absolute; top: -5px; left: 12%; right: 12%; height: 3px;
  background: var(--primary); box-shadow: 0 0 16px var(--primary), 0 0 34px var(--primary);
}
.cyber-rain {
  position: absolute; inset: -20% 0 0; opacity: .32; pointer-events: none;
  background: repeating-linear-gradient(104deg, transparent 0 10px, color-mix(in srgb, var(--accent) 48%, transparent) 10px 11px);
  animation: gss-cyber-rain 1.1s linear infinite;
}
.cyber-glow { position: absolute; inset: auto 0 0; height: 48%; background: linear-gradient(0deg, color-mix(in srgb, var(--primary) 42%, transparent), transparent); filter: blur(18px); }
.cyber-panel {
  position: relative; z-index: 2; padding: var(--pad); border: 1px solid color-mix(in srgb, var(--primary) 32%, var(--border));
  border-radius: var(--radius); background: color-mix(in srgb, var(--card) 74%, transparent);
  backdrop-filter: blur(18px) saturate(130%); box-shadow: 0 30px 90px rgba(0,0,0,.55);
}
.cyber-panel .title { text-shadow: 0 0 26px color-mix(in srgb, var(--primary) 62%, transparent); }
.cyber-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: var(--gap); margin-top: var(--gap); }
.cyber-grid .card { margin: 0; border-color: color-mix(in srgb, var(--primary) 22%, var(--border)); }
@keyframes gss-cyber-rain { to { transform: translate3d(-34px, 88px, 0); } }
@media (max-width: 700px) { .cyber-scene { height: 210px; } .cyber-buildings { inset: 34% -20% -40%; } }
`,

  orbit: `
.orbit { position: relative; }
.orbit-scene {
  position: relative; height: clamp(260px, 38vw, 410px); display: grid; place-items: center; overflow: hidden;
  margin-bottom: calc(var(--gap) * -1 + 8px); border: 1px solid var(--border); border-radius: var(--radius);
  background: radial-gradient(circle at 50% 46%, color-mix(in srgb, var(--secondary) 22%, transparent), transparent 52%), var(--background);
}
.orbit-stars { position: absolute; inset: 0; opacity: .85; background-image:
  radial-gradient(1px 1px at 12% 22%, #fff, transparent), radial-gradient(1px 1px at 28% 68%, #fff, transparent),
  radial-gradient(1.5px 1.5px at 44% 14%, #fff, transparent), radial-gradient(1px 1px at 62% 78%, #fff, transparent),
  radial-gradient(1.5px 1.5px at 76% 32%, #fff, transparent), radial-gradient(1px 1px at 88% 62%, #fff, transparent),
  radial-gradient(1px 1px at 52% 54%, #fff, transparent), radial-gradient(1.5px 1.5px at 18% 84%, #fff, transparent);
  animation: gss-orbit-twinkle 6s ease-in-out infinite alternate;
}
.orbit-core {
  width: 78px; height: 78px; border-radius: 50%; z-index: 2;
  background: radial-gradient(circle at 32% 28%, #fff, var(--primary) 34%, color-mix(in srgb, var(--secondary) 70%, #000) 78%);
  box-shadow: 0 0 40px color-mix(in srgb, var(--primary) 70%, transparent), 0 0 120px color-mix(in srgb, var(--secondary) 46%, transparent);
}
.orbit-ring { position: absolute; top: 50%; left: 50%; border: 1px solid color-mix(in srgb, var(--primary) 34%, transparent); border-radius: 50%; transform: translate(-50%, -50%); }
.orbit-ring.ring-a { width: min(64%, 340px); height: min(34%, 170px); animation: gss-orbit-spin 24s linear infinite; }
.orbit-ring.ring-b { width: min(88%, 470px); height: min(48%, 240px); border-color: color-mix(in srgb, var(--secondary) 28%, transparent); animation: gss-orbit-spin 38s linear infinite reverse; }
.orbit-ring::after { content: ""; position: absolute; inset: 14%; border: 1px dashed color-mix(in srgb, var(--accent) 18%, transparent); border-radius: 50%; }
.planet { position: absolute; top: 50%; right: -8px; width: 17px; height: 17px; margin-top: -8px; border-radius: 50%; background: radial-gradient(circle at 30% 28%, #fff, var(--accent) 40%, #08080B 100%); box-shadow: 0 0 22px color-mix(in srgb, var(--accent) 80%, transparent); }
.planet.planet-b { width: 11px; height: 11px; top: 18%; right: 12%; background: radial-gradient(circle at 30% 28%, #fff, var(--secondary) 42%, #08080B 100%); }
.orbit-hero { position: relative; z-index: 3; margin-top: -46px; padding: var(--pad); border: 1px solid var(--border); border-radius: var(--radius); background: color-mix(in srgb, var(--card) 82%, transparent); backdrop-filter: blur(16px); box-shadow: var(--shadow); }
.orbit-hero .stats { margin-top: var(--gap); }
.orbit-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: var(--gap); margin-top: var(--gap); }
.orbit-grid .card { margin: 0; }
@keyframes gss-orbit-spin { to { transform: translate(-50%, -50%) rotate(360deg); } }
@keyframes gss-orbit-twinkle { from { opacity: .45; } to { opacity: .95; } }
`,

  "glass-depth": `
.glass { position: relative; perspective: 1200px; }
.glass-orb { position: absolute; width: 320px; height: 320px; border-radius: 50%; filter: blur(70px); opacity: .45; pointer-events: none; }
.glass-orb.orb-a { top: -40px; left: -60px; background: var(--primary); }
.glass-orb.orb-b { right: -80px; bottom: 10%; background: var(--secondary); opacity: .32; }
.glass-stage { position: relative; transform-style: preserve-3d; padding: 18px 0; }
.glass-hero {
  position: relative; z-index: 2; padding: calc(var(--pad) * 1.15); transform: rotateX(2deg) rotateY(-3deg);
  border: 1px solid color-mix(in srgb, #FFFFFF 36%, transparent); border-radius: calc(var(--radius) + 10px);
  background: linear-gradient(135deg, color-mix(in srgb, #FFFFFF 18%, transparent), color-mix(in srgb, #FFFFFF 5%, transparent));
  box-shadow: 0 34px 80px rgba(0,0,0,.26), inset 0 1px 0 color-mix(in srgb, #FFFFFF 55%, transparent);
  backdrop-filter: blur(22px) saturate(150%);
}
.glass-hero::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; background: linear-gradient(115deg, color-mix(in srgb, #FFFFFF 26%, transparent), transparent 38%); }
.glass-ribbon { position: relative; z-index: 1; margin: calc(var(--gap) * -1) 26px 0; padding: 18px; border-radius: var(--radius); background: color-mix(in srgb, var(--card) 92%, transparent); border: 1px solid var(--border); box-shadow: var(--shadow); }
.glass-ribbon .stats { margin-top: 0; }
.glass-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: var(--gap); margin-top: calc(var(--gap) * 1.2); }
.glass-grid .card { margin: 0; background: color-mix(in srgb, var(--card) 70%, transparent); backdrop-filter: blur(18px); border-color: color-mix(in srgb, var(--border) 72%, transparent); transition: transform .35s ease, box-shadow .35s ease; }
.glass-grid .card:hover { transform: translateY(-4px) rotateX(1.5deg); box-shadow: 0 26px 60px rgba(0,0,0,.22); }
@media (max-width: 700px) { .glass-hero { transform: none; } .glass-ribbon { margin: var(--gap) 0 0; } }
`,

  chrome: `
.chrome { position: relative; overflow: hidden; }
.chrome-stage { position: relative; height: clamp(220px, 32vw, 340px); display: grid; place-items: center; margin-bottom: calc(var(--gap) * -1); }
.chrome-blob {
  width: min(58vw, 300px); aspect-ratio: 1; border-radius: 46% 54% 58% 42% / 48% 42% 58% 52%;
  background: conic-gradient(from 210deg, #FAFAFA, #7A7A85 10%, #09090B 24%, #E4E4E7 36%, #52525B 50%, #F8FAFC 64%, #18181B 78%, #D4D4D8 90%, #FAFAFA);
  box-shadow: inset -18px -22px 46px rgba(0,0,0,.55), inset 16px 18px 40px rgba(255,255,255,.5), 0 40px 90px rgba(0,0,0,.5);
  animation: gss-chrome-morph 16s ease-in-out infinite alternate, gss-chrome-spin 28s linear infinite;
}
.chrome-ring { position: absolute; width: min(72vw, 390px); aspect-ratio: 1; border-radius: 50%; border: 1px solid color-mix(in srgb, #FFFFFF 34%, transparent); transform: rotateX(72deg); box-shadow: 0 0 60px color-mix(in srgb, var(--accent) 26%, transparent); }
.chrome-hero { position: relative; z-index: 2; padding: var(--pad); border: 1px solid color-mix(in srgb, #FFFFFF 16%, var(--border)); border-radius: var(--radius); background: color-mix(in srgb, var(--card) 78%, transparent); backdrop-filter: blur(18px); text-align: center; }
.chrome-hero .identity { text-align: center; }
.chrome-hero .avatar { margin-left: auto; margin-right: auto; }
.chrome-hero .chips { justify-content: center; }
.chrome-hero .title { font-size: clamp(38px, 6vw, 68px); text-transform: uppercase; letter-spacing: -0.03em; background: linear-gradient(100deg, #FFFFFF, #A1A1AA 38%, #FFFFFF 56%, #52525B 78%); -webkit-background-clip: text; background-clip: text; color: transparent; }
.chrome-hero .stats { margin-top: var(--gap); }
.chrome-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: var(--gap); margin-top: var(--gap); }
.chrome-grid .card { margin: 0; background: linear-gradient(160deg, color-mix(in srgb, var(--card) 94%, #FFFFFF 6%), var(--card)); }
@keyframes gss-chrome-morph {
  0% { border-radius: 46% 54% 58% 42% / 48% 42% 58% 52%; }
  50% { border-radius: 58% 42% 44% 56% / 40% 58% 42% 60%; }
  100% { border-radius: 38% 62% 52% 48% / 58% 44% 56% 42%; }
}
@keyframes gss-chrome-spin { to { transform: rotate(360deg); } }
`,

  island: `
.island { position: relative; }
.island-scene {
  position: relative; height: clamp(260px, 36vw, 400px); overflow: hidden; margin-bottom: calc(var(--gap) * -1 + 6px);
  border: 1px solid var(--border); border-radius: var(--radius);
  background: linear-gradient(180deg, color-mix(in srgb, var(--secondary) 26%, var(--background)), color-mix(in srgb, var(--primary) 12%, var(--background)) 62%, color-mix(in srgb, #04121A 82%, var(--background)));
}
.island-sun { position: absolute; top: 16%; left: 50%; width: 120px; height: 120px; margin-left: -60px; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--accent) 62%, #FFF) 0 18%, color-mix(in srgb, var(--accent) 34%, transparent) 46%, transparent 70%); filter: blur(2px); }
.island-cloud { position: absolute; width: 120px; height: 26px; border-radius: 999px; background: color-mix(in srgb, #FFFFFF 18%, transparent); filter: blur(8px); animation: gss-island-drift 18s ease-in-out infinite alternate; }
.island-cloud.cloud-a { top: 18%; left: 8%; }
.island-cloud.cloud-b { top: 30%; right: 10%; width: 160px; animation-duration: 24s; animation-direction: alternate-reverse; }
.island-land { position: absolute; left: 50%; top: 46%; width: min(62vw, 330px); height: 130px; transform: translateX(-50%); }
.island-land::before {
  content: ""; position: absolute; inset: 0; border-radius: 50%;
  background: radial-gradient(ellipse at 34% 26%, #86EFAC, #22C55E 32%, #15803D 58%, #052E16 100%);
  box-shadow: inset 0 -20px 34px rgba(0,0,0,.5), 0 18px 40px rgba(0,0,0,.35), 0 0 70px color-mix(in srgb, var(--primary) 26%, transparent);
}
.island-land::after {
  content: ""; position: absolute; left: 9%; right: 9%; top: 52%; height: 88px; background: linear-gradient(180deg, #14532D, #052E16 60%, #02110E);
  clip-path: polygon(0 0, 100% 0, 78% 100%, 22% 100%); filter: drop-shadow(0 18px 22px rgba(0,0,0,.45));
}
.island-tree { position: absolute; bottom: 46%; width: 0; height: 0; border-left: 9px solid transparent; border-right: 9px solid transparent; border-bottom: 26px solid #166534; filter: drop-shadow(0 4px 6px rgba(0,0,0,.4)); z-index: 2; }
.island-tree::after { content: ""; position: absolute; left: -2px; top: 24px; width: 4px; height: 10px; background: #3F2A1D; }
.island-tree.tree-a { left: 26%; }
.island-tree.tree-b { left: 46%; bottom: 52%; transform: scale(1.2); }
.island-tree.tree-c { right: 24%; bottom: 48%; transform: scale(.8); }
.island-water { position: absolute; left: -18%; right: -18%; bottom: -54px; height: 100px; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--secondary) 40%, transparent); background: radial-gradient(ellipse, color-mix(in srgb, var(--secondary) 30%, transparent), transparent 62%); animation: gss-island-water 7s ease-in-out infinite alternate; }
.island-hero { position: relative; z-index: 3; margin-top: -34px; padding: var(--pad); border: 1px solid var(--border); border-radius: var(--radius); background: color-mix(in srgb, var(--card) 84%, transparent); backdrop-filter: blur(16px); box-shadow: var(--shadow); }
.island-hero .stats { margin-top: var(--gap); }
.island-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: var(--gap); margin-top: var(--gap); }
.island-grid .card { margin: 0; }
@keyframes gss-island-drift { to { transform: translate3d(40px, -8px, 0); } }
@keyframes gss-island-water { from { opacity: .45; transform: scaleX(.97); } to { opacity: .85; transform: scaleX(1.03); } }
@media (max-width: 700px) { .island-land { width: 72vw; } }
`,
};

const DENSITY: Record<ThemeDocument["layout"]["density"], { pad: string; gap: string }> = {
  compact: { pad: "22px", gap: "12px" },
  comfortable: { pad: "30px", gap: "18px" },
  airy: { pad: "42px", gap: "26px" },
};

/** Layout tokens + composition CSS. */
export function buildLayoutCss(theme: ThemeDocument): string {
  const density = DENSITY[theme.layout.density];
  return `:root {
  --pad: ${density.pad};
  --gap: ${density.gap};
  --maxw: ${theme.layout.maxWidth}px;
  --align: ${theme.layout.align};
}
.wrap { max-width: var(--maxw); }
${COMPOSITION_CSS[theme.layout.composition]}`;
}

export function compositionNote(theme: ThemeDocument) {
  const entry = compositionEntry(theme.layout.composition);
  return {
    id: theme.layout.composition,
    label: entry.label,
    description: entry.description,
  };
}

/** Static sites get every effect; README files get a documented fallback. */
export function compositionReadmeNote(theme: ThemeDocument) {
  const composition = theme.layout.composition as ThemeComposition;
  const notes: Record<ThemeComposition, string> = {
    "hero-split": "Markdown stacks the hero; the two columns become consecutive blocks.",
    poster: "The title becomes a centered H1 and the banner an image.",
    magazine: "Sections become single-column prose with horizontal rules.",
    bento: "Tiles collapse into stacked sections; sizes are lost.",
    terminal: "Rendered with code blocks and a monospace feel.",
    hud: "Panels become tables and badges.",
    timeline: "Sections become an ordered list.",
    sidebar: "The rail is dropped; the profile header moves to the top.",
    stack: "Numbered headings and dividers.",
    canvas: "Floating cards collapse into a single column.",
    "cyber-city": "3D is Pages-only: export a static PNG or GIF banner for the README.",
    orbit: "3D is Pages-only: export a static PNG or GIF banner for the README.",
    "glass-depth": "Depth is Pages-only: the README gets flat sections.",
    chrome: "3D is Pages-only: export a static PNG or GIF banner for the README.",
    island: "3D is Pages-only: export a static PNG or GIF banner for the README.",
  };
  return notes[composition];
}
