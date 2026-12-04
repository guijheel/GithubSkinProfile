import {
  ANIMATION_BACKGROUNDS,
  ANIMATION_EFFECTS,
  ANIMATION_ENTRANCES,
  ANIMATION_INTERACTIONS,
  animationPreset,
  type AnimationBackground,
  type AnimationEasing,
  type AnimationEffect,
  type AnimationEntrance,
  type AnimationInteraction,
  type AnimationTimelineTarget,
  type AnimationTrigger,
} from "@/lib/themes/catalog";
import type { ThemeDocument } from "@/lib/themes/schema";

/**
 * The animation engine is independent from the visual theme: any theme can run
 * any animation pack. It emits plain CSS — no JavaScript, no canvas, no WebGL —
 * and every rule sits behind `prefers-reduced-motion` guards.
 */

export type AnimationTimelineEntry = {
  target: AnimationTimelineTarget;
  animation: AnimationEntrance;
  startMs: number;
  durationMs: number;
};

export type ResolvedAnimations = {
  preset: string;
  entrance: AnimationEntrance;
  interactions: AnimationInteraction[];
  effects: AnimationEffect[];
  background: AnimationBackground;
  durationMs: number;
  delayMs: number;
  intensity: number;
  speed: number;
  easing: AnimationEasing;
  repeat: "once" | "infinite";
  trigger: AnimationTrigger;
  timeline: AnimationTimelineEntry[];
  /** False when the resolved pack does nothing at all. */
  active: boolean;
};

const EASING_CURVES: Record<AnimationEasing, string> = {
  ease: "ease",
  "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
  "ease-in-out": "cubic-bezier(0.65, 0, 0.35, 1)",
  linear: "linear",
  spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
};

export function resolveAnimations(theme: ThemeDocument): ResolvedAnimations {
  const config = theme.animations;
  const preset = animationPreset(config.preset);

  if (config.preset === "none") {
    return {
      preset: "none",
      entrance: "none",
      interactions: [],
      effects: [],
      background: "none",
      durationMs: 0,
      delayMs: 0,
      intensity: 0,
      speed: 1,
      easing: "ease",
      repeat: "once",
      trigger: "load",
      timeline: [],
      active: false,
    };
  }

  const entrance = config.entrance === "auto" ? preset.entrance : config.entrance;
  const effects = config.effects.length > 0 ? config.effects : preset.effects;
  const background = config.background !== "none" ? config.background : preset.background;

  const active =
    entrance !== "none" ||
    effects.length > 0 ||
    background !== "none" ||
    config.interactions.length > 0 ||
    config.timeline.length > 0;

  return {
    preset: config.preset,
    entrance,
    interactions: config.interactions,
    effects,
    background,
    durationMs: config.durationMs,
    delayMs: config.delayMs,
    intensity: config.intensity,
    speed: config.speed,
    easing: config.easing,
    repeat: config.repeat,
    trigger: config.trigger,
    timeline: config.timeline,
    active,
  };
}

function noiseDataUri() {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">' +
    '<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/></filter>' +
    '<rect width="160" height="160" filter="url(#n)" opacity="0.5"/></svg>';
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * Builds the CSS for an animation pack. All selectors are fixed strings; no
 * theme value is interpolated into a selector, so a theme cannot inject CSS
 * beyond its validated numeric/color tokens.
 */
export function buildAnimationCss(animations: ResolvedAnimations): string {
  if (!animations.active) {
    return `/* Animation pack: none */`;
  }

  const distance = Math.round(10 + animations.intensity * 0.26);
  const duration = Math.max(120, Math.round(animations.durationMs / animations.speed));
  const easing = EASING_CURVES[animations.easing];
  const repeat = animations.repeat === "infinite" ? "infinite" : "1";
  const entrance = `gss-${animations.entrance}`;

  const triggerRule =
    animations.trigger === "hover"
      ? `.gss-enter { animation-play-state: paused; }
.gss-enter:hover, .gss-enter:focus-within { animation-play-state: running; }`
      : animations.trigger === "scroll"
        ? `.gss-enter {
  animation-timeline: view();
  animation-range: entry 0% cover 32%;
}`
        : "";

  const timelineCss = animations.timeline
    .map((entry) => {
      const start = Math.max(0, Math.round(entry.startMs));
      const run = Math.max(100, Math.round(entry.durationMs));
      return `.gss-timeline [data-timeline="${entry.target}"] {
  animation: gss-${entry.animation} ${run}ms ${easing} ${start}ms both;
}`;
    })
    .join("\n");

  const effects: string[] = [];
  const has = (id: AnimationEffect) => animations.effects.includes(id);

  if (has("glitch")) {
    effects.push(`@keyframes gss-glitch {
  0%, 92%, 100% { text-shadow: none; transform: translate(0); }
  93% { text-shadow: -2px 0 #ff2d95, 2px 0 #00e5ff; transform: translateX(1px); }
  95% { text-shadow: 2px 0 #ff2d95, -2px 0 #00e5ff; transform: translateX(-1px); }
  97% { text-shadow: -1px 0 #ff2d95, 1px 0 #00e5ff; transform: translateX(0); }
}
body.fx-glitch .title { animation: gss-glitch ${Math.round(5200 / animations.speed)}ms steps(1, end) infinite; }`);
  }

  if (has("scanlines")) {
    effects.push(`body.fx-scanlines::after {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 40;
  background: repeating-linear-gradient(
    0deg,
    rgba(0, 0, 0, 0.22) 0 1px,
    transparent 1px 3px
  );
  mix-blend-mode: multiply;
}`);
  }

  if (has("noise")) {
    effects.push(`body.fx-noise::after {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 41;
  opacity: ${(animations.intensity / 100) * 0.35};
  background-image: ${noiseDataUri()};
  background-size: 160px 160px;
  animation: gss-grain ${Math.round(900 / animations.speed)}ms steps(3, end) infinite;
}
@keyframes gss-grain {
  0% { background-position: 0 0; }
  33% { background-position: -18px 12px; }
  66% { background-position: 14px -10px; }
  100% { background-position: 0 0; }
}`);
  }

  if (has("particles")) {
    effects.push(`body.fx-particles::before {
  content: "";
  position: fixed;
  inset: -10%;
  pointer-events: none;
  z-index: 0;
  background-image:
    radial-gradient(2px 2px at 12% 24%, color-mix(in srgb, var(--primary) 70%, transparent), transparent 60%),
    radial-gradient(2px 2px at 68% 12%, color-mix(in srgb, var(--accent) 60%, transparent), transparent 60%),
    radial-gradient(3px 3px at 38% 78%, color-mix(in srgb, var(--secondary) 55%, transparent), transparent 60%),
    radial-gradient(2px 2px at 84% 62%, color-mix(in srgb, var(--primary) 45%, transparent), transparent 60%);
  animation: gss-drift ${Math.round(26000 / animations.speed)}ms linear infinite alternate;
}
@keyframes gss-drift {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(-2%, -3%, 0); }
}`);
  }

  if (has("starfield")) {
    effects.push(`body.fx-starfield::before {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image:
    radial-gradient(1px 1px at 20% 30%, #fff, transparent),
    radial-gradient(1px 1px at 70% 20%, #fff, transparent),
    radial-gradient(1.5px 1.5px at 45% 65%, #fff, transparent),
    radial-gradient(1px 1px at 85% 75%, #fff, transparent),
    radial-gradient(1px 1px at 10% 85%, #fff, transparent);
  opacity: 0.5;
  animation: gss-twinkle ${Math.round(8000 / animations.speed)}ms ease-in-out infinite alternate;
}
@keyframes gss-twinkle {
  from { opacity: 0.25; }
  to { opacity: 0.7; }
}`);
  }

  if (has("aurora")) {
    effects.push(`body.fx-aurora::before {
  content: "";
  position: fixed;
  inset: -20% -10%;
  pointer-events: none;
  z-index: 0;
  background:
    radial-gradient(40% 30% at 20% 10%, color-mix(in srgb, var(--primary) 35%, transparent), transparent 70%),
    radial-gradient(35% 25% at 75% 25%, color-mix(in srgb, var(--secondary) 30%, transparent), transparent 70%);
  filter: blur(38px);
  animation: gss-aurora ${Math.round(22000 / animations.speed)}ms ease-in-out infinite alternate;
}
@keyframes gss-aurora {
  from { transform: translate3d(-3%, 0, 0) rotate(-2deg); }
  to { transform: translate3d(3%, -2%, 0) rotate(2deg); }
}`);
  }

  if (has("neon-glow")) {
    effects.push(`.fx-neon-glow .title {
  text-shadow:
    0 0 6px color-mix(in srgb, var(--primary) 70%, transparent),
    0 0 22px color-mix(in srgb, var(--primary) 45%, transparent);
}
.fx-neon-glow .card {
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--primary) 35%, transparent),
    0 0 32px -10px color-mix(in srgb, var(--primary) 55%, transparent);
}`);
  }

  if (has("shimmer")) {
    effects.push(`.fx-shimmer .card { position: relative; overflow: hidden; }
.fx-shimmer .card::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    110deg,
    transparent 20%,
    color-mix(in srgb, var(--text) 12%, transparent) 45%,
    transparent 70%
  );
  transform: translateX(-120%);
  animation: gss-shimmer ${Math.round(5200 / animations.speed)}ms ease-in-out infinite;
}
@keyframes gss-shimmer {
  0%, 60% { transform: translateX(-120%); }
  100% { transform: translateX(120%); }
}`);
  }

  if (has("parallax")) {
    effects.push(`.fx-parallax .hero {
  background-attachment: fixed;
  background-size: cover;
}
.fx-parallax .card {
  transform: translateZ(0);
}`);
  }

  if (has("wave")) {
    effects.push(`.fx-wave .card::before {
  content: "";
  display: block;
  height: 42px;
  margin: -28px -28px 18px;
  background:
    radial-gradient(120% 100% at 50% 100%, color-mix(in srgb, var(--primary) 40%, transparent), transparent 70%);
  border-radius: inherit;
}`);
  }

  if (has("typing")) {
    effects.push(`.fx-typing .title {
  overflow: hidden;
  border-right: 2px solid var(--accent);
  white-space: nowrap;
  width: 0;
  animation:
    gss-type ${Math.round(duration * 3)}ms steps(28, end) ${animations.delayMs}ms forwards,
    gss-caret 900ms step-end infinite;
}
@keyframes gss-type { to { width: 100%; } }
@keyframes gss-caret { 50% { border-color: transparent; } }`);
  }

  if (has("count-up")) {
    effects.push(`@property --gss-count {
  syntax: "<integer>";
  inherits: false;
  initial-value: 0;
}
.fx-count-up .stat strong {
  animation: gss-count ${Math.round(1800 / animations.speed)}ms ${easing} both;
  counter-reset: gssnum var(--gss-count);
}
.fx-count-up .stat strong::after { content: ""; }
@keyframes gss-count {
  from { --gss-count: 0; }
  to { --gss-count: 100; }
}`);
  }

  if (has("tilt-3d")) {
    effects.push(`.fx-tilt-3d .card {
  transition: transform 220ms ease;
  transform-style: preserve-3d;
}
@media (hover: hover) {
  .fx-tilt-3d .card:hover {
    transform: perspective(900px) rotateX(3deg) rotateY(-5deg) translateY(-2px);
  }
}`);
  }

  if (has("cursor-trail")) {
    effects.push(`.fx-cursor-trail .hero { position: relative; }
.fx-cursor-trail .hero::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  background: radial-gradient(
    220px 220px at 60% 30%,
    color-mix(in srgb, var(--accent) 22%, transparent),
    transparent 70%
  );
  opacity: 0;
  transition: opacity 240ms ease;
}
.fx-cursor-trail .hero:hover::after { opacity: 1; }`);
  }

  const interactions: string[] = [];
  const hasInteraction = (id: AnimationInteraction) =>
    animations.interactions.includes(id);

  if (hasInteraction("hover-lift")) {
    interactions.push(`@media (hover: hover) {
  .card { transition: transform 220ms ease, box-shadow 220ms ease; }
  .card:hover { transform: translateY(-4px); }
}`);
  }
  if (hasInteraction("hover-glow")) {
    interactions.push(`@media (hover: hover) {
  .card { transition: box-shadow 220ms ease, border-color 220ms ease; }
  .card:hover {
    border-color: color-mix(in srgb, var(--primary) 55%, transparent);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--primary) 40%, transparent),
      0 24px 60px -36px color-mix(in srgb, var(--primary) 80%, transparent);
  }
}`);
  }
  if (hasInteraction("scale-on-hover")) {
    interactions.push(`@media (hover: hover) {
  .button, .chip, .swatch { transition: transform 180ms ease; }
  .button:hover, .chip:hover, .swatch:hover { transform: scale(1.03); }
}`);
  }
  if (hasInteraction("magnetic-buttons")) {
    interactions.push(`@media (hover: hover) {
  .button { transition: transform 180ms ${easing}; }
  .button:hover { transform: translateY(-1px) rotate(-1deg) scale(1.02); }
}`);
  }
  if (hasInteraction("border-animation")) {
    interactions.push(`@media (hover: hover) {
  .card { position: relative; }
  .card::after {
    content: "";
    position: absolute;
    inset: -1px;
    border-radius: inherit;
    padding: 1px;
    background: linear-gradient(120deg, var(--primary), var(--accent), var(--secondary));
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
    opacity: 0;
    transition: opacity 240ms ease;
    pointer-events: none;
  }
  .card:hover::after { opacity: 1; }
}`);
  }
  if (hasInteraction("gradient-shift")) {
    interactions.push(`@keyframes gss-gradient-shift {
  from { background-position: 0% 50%; }
  to { background-position: 100% 50%; }
}
.hero, .banner {
  background-size: 220% 220%;
  animation: gss-gradient-shift ${Math.round(14000 / animations.speed)}ms ease-in-out infinite alternate;
}`);
  }
  if (hasInteraction("floating-elements")) {
    interactions.push(`@keyframes gss-float {
  from { transform: translateY(0); }
  to { transform: translateY(-6px); }
}
.chip, .avatar { animation: gss-float ${Math.round(6000 / animations.speed)}ms ease-in-out infinite alternate; }`);
  }

  const backgroundCss = buildBackgroundCss(animations);

  return `/* Animation engine — preset: ${animations.preset} */
:root {
  --gss-anim-duration: ${duration}ms;
  --gss-anim-delay: ${animations.delayMs}ms;
  --gss-anim-ease: ${easing};
  --gss-anim-distance: ${distance}px;
}

@keyframes gss-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes gss-fade-up {
  from { opacity: 0; transform: translate3d(0, var(--gss-anim-distance), 0); }
  to { opacity: 1; transform: none; }
}
@keyframes gss-fade-down {
  from { opacity: 0; transform: translate3d(0, calc(var(--gss-anim-distance) * -1), 0); }
  to { opacity: 1; transform: none; }
}
@keyframes gss-slide-left {
  from { opacity: 0; transform: translate3d(var(--gss-anim-distance), 0, 0); }
  to { opacity: 1; transform: none; }
}
@keyframes gss-slide-right {
  from { opacity: 0; transform: translate3d(calc(var(--gss-anim-distance) * -1), 0, 0); }
  to { opacity: 1; transform: none; }
}
@keyframes gss-zoom-in {
  from { opacity: 0; transform: scale(0.92); }
  to { opacity: 1; transform: none; }
}
@keyframes gss-blur-reveal {
  from { opacity: 0; filter: blur(14px); }
  to { opacity: 1; filter: none; }
}
@keyframes gss-stagger-reveal {
  from { opacity: 0; transform: translate3d(0, calc(var(--gss-anim-distance) * .7), 0); }
  to { opacity: 1; transform: none; }
}

.gss-enter {
  animation: ${entrance} var(--gss-anim-duration) var(--gss-anim-ease) var(--gss-anim-delay) ${repeat} both;
}
.gss-stagger > * {
  animation: gss-stagger-reveal var(--gss-anim-duration) var(--gss-anim-ease) both;
}
.gss-stagger > *:nth-child(1) { animation-delay: calc(var(--gss-anim-delay) + 0ms); }
.gss-stagger > *:nth-child(2) { animation-delay: calc(var(--gss-anim-delay) + 90ms); }
.gss-stagger > *:nth-child(3) { animation-delay: calc(var(--gss-anim-delay) + 180ms); }
.gss-stagger > *:nth-child(4) { animation-delay: calc(var(--gss-anim-delay) + 270ms); }
.gss-stagger > *:nth-child(5) { animation-delay: calc(var(--gss-anim-delay) + 360ms); }
${triggerRule}
${timelineCss}
${effects.join("\n")}
${interactions.join("\n")}
${backgroundCss}

/* Motion is a preference, not a decoration. */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
    background-attachment: scroll !important;
  }
  .gss-enter { opacity: 1 !important; transform: none !important; filter: none !important; }
}`;
}

function buildBackgroundCss(animations: ResolvedAnimations): string {
  const speed = animations.speed;

  switch (animations.background) {
    case "animated-gradient":
      return `@keyframes gss-bg-gradient {
  from { background-position: 0% 50%; }
  to { background-position: 100% 50%; }
}
body.bg-animated-gradient {
  background-size: 240% 240%;
  animation: gss-bg-gradient ${Math.round(20000 / speed)}ms ease-in-out infinite alternate;
}`;
    case "moving-grid":
      return `body.bg-moving-grid::before {
  content: "";
  position: fixed;
  inset: -20%;
  pointer-events: none;
  z-index: 0;
  background-image:
    linear-gradient(color-mix(in srgb, var(--border) 60%, transparent) 1px, transparent 1px),
    linear-gradient(90deg, color-mix(in srgb, var(--border) 60%, transparent) 1px, transparent 1px);
  background-size: 46px 46px;
  mask-image: radial-gradient(70% 60% at 50% 40%, #000, transparent);
  animation: gss-grid ${Math.round(18000 / speed)}ms linear infinite;
}
@keyframes gss-grid {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(-46px, -46px, 0); }
}`;
    case "floating-orbs":
      return `body.bg-floating-orbs::before {
  content: "";
  position: fixed;
  inset: -15%;
  pointer-events: none;
  z-index: 0;
  background:
    radial-gradient(28% 26% at 18% 22%, color-mix(in srgb, var(--primary) 42%, transparent), transparent 70%),
    radial-gradient(24% 22% at 78% 18%, color-mix(in srgb, var(--accent) 32%, transparent), transparent 70%),
    radial-gradient(26% 24% at 58% 82%, color-mix(in srgb, var(--secondary) 30%, transparent), transparent 70%);
  filter: blur(12px);
  animation: gss-orbs ${Math.round(24000 / speed)}ms ease-in-out infinite alternate;
}
@keyframes gss-orbs {
  from { transform: translate3d(-2%, 1%, 0) scale(1); }
  to { transform: translate3d(2%, -2%, 0) scale(1.06); }
}`;
    case "starfield":
      return `body.bg-starfield::before {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image:
    radial-gradient(1px 1px at 15% 25%, #fff, transparent),
    radial-gradient(1px 1px at 62% 14%, #fff, transparent),
    radial-gradient(1.5px 1.5px at 34% 72%, #fff, transparent),
    radial-gradient(1px 1px at 82% 58%, #fff, transparent),
    radial-gradient(1px 1px at 48% 42%, #fff, transparent);
  opacity: 0.45;
  animation: gss-twinkle-bg ${Math.round(9000 / speed)}ms ease-in-out infinite alternate;
}
@keyframes gss-twinkle-bg { from { opacity: 0.22; } to { opacity: 0.62; } }`;
    case "aurora":
      return `body.bg-aurora::before {
  content: "";
  position: fixed;
  inset: -25% -10%;
  pointer-events: none;
  z-index: 0;
  background:
    linear-gradient(100deg, transparent 30%, color-mix(in srgb, var(--primary) 26%, transparent) 45%, transparent 60%),
    linear-gradient(80deg, transparent 40%, color-mix(in srgb, var(--secondary) 22%, transparent) 55%, transparent 70%);
  filter: blur(30px);
  animation: gss-aurora-bg ${Math.round(26000 / speed)}ms ease-in-out infinite alternate;
}
@keyframes gss-aurora-bg {
  from { transform: translate3d(-4%, 0, 0) skewY(-3deg); }
  to { transform: translate3d(4%, -3%, 0) skewY(3deg); }
}`;
    case "matrix-rain":
      return `body.bg-matrix-rain::before {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image:
    repeating-linear-gradient(180deg,
      transparent 0 12px,
      color-mix(in srgb, var(--primary) 40%, transparent) 12px 13px,
      transparent 13px 26px),
    repeating-linear-gradient(180deg, transparent 0 24px,
      color-mix(in srgb, var(--secondary) 22%, transparent) 24px 25px,
      transparent 25px 50px);
  background-size: 22px 100%, 34px 100%;
  opacity: 0.35;
  animation: gss-rain ${Math.round(2200 / speed)}ms linear infinite;
}
@keyframes gss-rain { to { background-position: 0 100vh, 0 100vh; } }`;
    case "particles-network":
      return `body.bg-particles-network::before {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image:
    radial-gradient(1.5px 1.5px at 20% 30%, color-mix(in srgb, var(--primary) 80%, transparent), transparent),
    radial-gradient(1.5px 1.5px at 70% 60%, color-mix(in srgb, var(--accent) 80%, transparent), transparent),
    radial-gradient(1.5px 1.5px at 40% 80%, color-mix(in srgb, var(--secondary) 80%, transparent), transparent),
    linear-gradient(115deg, transparent 49.6%, color-mix(in srgb, var(--border) 55%, transparent) 50%, transparent 50.4%);
  opacity: 0.5;
  animation: gss-network ${Math.round(16000 / speed)}ms ease-in-out infinite alternate;
}
@keyframes gss-network {
  from { transform: scale(1) translateY(0); opacity: 0.32; }
  to { transform: scale(1.03) translateY(-1%); opacity: 0.55; }
}`;
    case "liquid":
      return `body.bg-liquid::before {
  content: "";
  position: fixed;
  inset: -20%;
  pointer-events: none;
  z-index: 0;
  background:
    radial-gradient(38% 34% at 30% 30%, color-mix(in srgb, var(--primary) 34%, transparent), transparent 70%),
    radial-gradient(32% 30% at 68% 66%, color-mix(in srgb, var(--accent) 30%, transparent), transparent 70%);
  filter: blur(26px);
  animation: gss-liquid ${Math.round(30000 / speed)}ms ease-in-out infinite alternate;
}
@keyframes gss-liquid {
  from { border-radius: 42% 58% 63% 37% / 45% 42% 58% 55%; transform: rotate(-2deg) scale(1); }
  to { border-radius: 56% 44% 38% 62% / 52% 60% 40% 48%; transform: rotate(2deg) scale(1.05); }
}`;
    default:
      return "";
  }
}

/** Human-readable list used by theme pages and compatibility badges. */
export function animationSummary(animations: ResolvedAnimations) {
  const label = <T extends { id: string; label: string }>(
    list: readonly T[],
    id: string,
  ) => list.find((entry) => entry.id === id)?.label ?? id;

  return {
    preset: animations.preset,
    entrance: animations.entrance === "none" ? null : label(ANIMATION_ENTRANCES, animations.entrance),
    interactions: animations.interactions.map((id) => label(ANIMATION_INTERACTIONS, id)),
    effects: animations.effects.map((id) => label(ANIMATION_EFFECTS, id)),
    background:
      animations.background === "none" ? null : label(ANIMATION_BACKGROUNDS, animations.background),
    durationMs: animations.durationMs,
    trigger: animations.trigger,
    cost:
      animations.effects.length >= 3
        ? ("high" as const)
        : animations.effects.length >= 1
          ? ("medium" as const)
          : ("low" as const),
  };
}

/**
 * Compact CSS for the in-app live preview. The React preview does not share the
 * static site's DOM, so it gets a scoped subset: entrance, background layer and
 * overlay effects. The exported Pages site remains the full-fidelity renderer.
 */
export function buildPreviewCss(animations: ResolvedAnimations): string {
  if (!animations.active) return "";

  const duration = Math.max(120, Math.round(animations.durationMs / animations.speed));
  const easing = EASING_CURVES[animations.easing];
  const distance = Math.round(8 + animations.intensity * 0.2);

  const frames: Record<AnimationEntrance, string> = {
    none: "from { opacity: 0; } to { opacity: 1; }",
    "fade-in": "from { opacity: 0; } to { opacity: 1; }",
    "fade-up": `from { opacity: 0; transform: translate3d(0, ${distance}px, 0); } to { opacity: 1; transform: none; }`,
    "fade-down": `from { opacity: 0; transform: translate3d(0, -${distance}px, 0); } to { opacity: 1; transform: none; }`,
    "slide-left": `from { opacity: 0; transform: translate3d(${distance}px, 0, 0); } to { opacity: 1; transform: none; }`,
    "slide-right": `from { opacity: 0; transform: translate3d(-${distance}px, 0, 0); } to { opacity: 1; transform: none; }`,
    "zoom-in": "from { opacity: 0; transform: scale(.93); } to { opacity: 1; transform: none; }",
    "blur-reveal": "from { opacity: 0; filter: blur(10px); } to { opacity: 1; filter: none; }",
    "stagger-reveal": `from { opacity: 0; transform: translate3d(0, ${distance * 0.7}px, 0); } to { opacity: 1; transform: none; }`,
  };

  const stepDelay =
    animations.entrance === "stagger-reveal"
      ? `.gss-preview-enter > * { animation: gss-preview-in ${duration}ms ${easing} both; }
.gss-preview-enter > *:nth-child(1) { animation-delay: ${animations.delayMs}ms; }
.gss-preview-enter > *:nth-child(2) { animation-delay: ${animations.delayMs + 90}ms; }
.gss-preview-enter > *:nth-child(3) { animation-delay: ${animations.delayMs + 180}ms; }
.gss-preview-enter > *:nth-child(4) { animation-delay: ${animations.delayMs + 270}ms; }`
      : ".gss-preview-enter { animation: gss-preview-in var(--p-dur) var(--p-ease) var(--p-delay) both; }";

  const background: Record<string, string> = {
    "animated-gradient": `background: linear-gradient(120deg, var(--th-primary), var(--th-accent), var(--th-secondary)); background-size: 240% 240%; animation: gss-preview-bg ${Math.round(14000 / animations.speed)}ms ease-in-out infinite alternate;`,
    "moving-grid": `background-image: linear-gradient(var(--th-border) 1px, transparent 1px), linear-gradient(90deg, var(--th-border) 1px, transparent 1px); background-size: 34px 34px; animation: gss-preview-grid ${Math.round(16000 / animations.speed)}ms linear infinite;`,
    "floating-orbs": `background: radial-gradient(30% 30% at 20% 20%, var(--th-primary), transparent 70%), radial-gradient(28% 28% at 80% 30%, var(--th-accent), transparent 70%), radial-gradient(30% 30% at 60% 85%, var(--th-secondary), transparent 70%); filter: blur(18px); opacity: .45; animation: gss-preview-orbs ${Math.round(18000 / animations.speed)}ms ease-in-out infinite alternate;`,
    starfield: `background-image: radial-gradient(1px 1px at 20% 30%, #fff, transparent), radial-gradient(1px 1px at 70% 20%, #fff, transparent), radial-gradient(1.5px 1.5px at 45% 70%, #fff, transparent); opacity: .4; animation: gss-preview-twinkle ${Math.round(7000 / animations.speed)}ms ease-in-out infinite alternate;`,
    aurora: `background: linear-gradient(100deg, transparent 30%, var(--th-primary) 48%, transparent 62%), linear-gradient(80deg, transparent 40%, var(--th-secondary) 58%, transparent 72%); filter: blur(24px); opacity: .5; animation: gss-preview-orbs ${Math.round(20000 / animations.speed)}ms ease-in-out infinite alternate;`,
    "matrix-rain": `background-image: repeating-linear-gradient(180deg, transparent 0 10px, var(--th-primary) 10px 11px, transparent 11px 22px); background-size: 18px 100%; opacity: .25; animation: gss-preview-rain ${Math.round(1800 / animations.speed)}ms linear infinite;`,
    "particles-network": `background-image: radial-gradient(1.5px 1.5px at 25% 30%, var(--th-primary), transparent), radial-gradient(1.5px 1.5px at 70% 60%, var(--th-accent), transparent), radial-gradient(1.5px 1.5px at 40% 80%, var(--th-secondary), transparent); opacity: .5; animation: gss-preview-twinkle ${Math.round(9000 / animations.speed)}ms ease-in-out infinite alternate;`,
    liquid: `background: radial-gradient(40% 36% at 30% 30%, var(--th-primary), transparent 70%), radial-gradient(34% 30% at 68% 66%, var(--th-accent), transparent 70%); filter: blur(20px); opacity: .45; animation: gss-preview-orbs ${Math.round(22000 / animations.speed)}ms ease-in-out infinite alternate;`,
  };

  const effectCss: string[] = [];
  if (animations.effects.includes("scanlines")) {
    effectCss.push(".gss-preview-fx { background: repeating-linear-gradient(0deg, rgba(0,0,0,.22) 0 1px, transparent 1px 3px); mix-blend-mode: multiply; }");
  }
  if (animations.effects.includes("noise")) {
    effectCss.push(".gss-preview-fx { opacity: .18; background-image: repeating-linear-gradient(45deg, #fff 0 1px, transparent 1px 3px); }");
  }
  if (animations.effects.includes("neon-glow")) {
    effectCss.push(".gss-preview-glow { box-shadow: inset 0 0 0 1px var(--th-primary), 0 0 40px -12px var(--th-primary); }");
  }
  if (animations.effects.includes("shimmer")) {
    effectCss.push(".gss-preview-glow::after { content: \"\"; position: absolute; inset: 0; background: linear-gradient(110deg, transparent 30%, rgba(255,255,255,.12) 48%, transparent 66%); transform: translateX(-120%); animation: gss-preview-shimmer 4200ms ease-in-out infinite; }");
  }

  return `
.gss-preview {
  --p-dur: ${duration}ms;
  --p-delay: ${animations.delayMs}ms;
  --p-ease: ${easing};
  position: relative;
  isolation: isolate;
}
@keyframes gss-preview-in { ${frames[animations.entrance]} }
@keyframes gss-preview-bg { from { background-position: 0% 50%; } to { background-position: 100% 50%; } }
@keyframes gss-preview-grid { from { background-position: 0 0; } to { background-position: 34px 34px; } }
@keyframes gss-preview-orbs { from { transform: translate3d(-2%, 0, 0) scale(1); } to { transform: translate3d(2%, -2%, 0) scale(1.05); } }
@keyframes gss-preview-twinkle { from { opacity: .2; } to { opacity: .55; } }
@keyframes gss-preview-rain { to { background-position: 0 100%; } }
@keyframes gss-preview-shimmer { 0%, 55% { transform: translateX(-120%); } 100% { transform: translateX(120%); } }
${stepDelay}
.gss-preview-bg { position: absolute; inset: 0; z-index: -1; pointer-events: none; ${background[animations.background] ?? ""} }
.gss-preview-fx { position: absolute; inset: 0; z-index: 3; pointer-events: none; }
${effectCss.join("\n")}
@media (prefers-reduced-motion: reduce) {
  .gss-preview *, .gss-preview-bg { animation: none !important; }
}
`;
}

/** Class list applied to the static site and the live preview container. */
export function animationClasses(animations: ResolvedAnimations) {
  return {
    enter: animations.entrance === "none" ? "" : "gss-enter",
    stagger: animations.entrance === "stagger-reveal" ? "gss-stagger" : "",
    effects: animations.effects.map((effect) => `fx-${effect}`).join(" "),
    background:
      animations.background === "none" ? "" : `bg-${animations.background}`,
    timeline: animations.timeline.length > 0 ? "gss-timeline" : "",
  };
}
