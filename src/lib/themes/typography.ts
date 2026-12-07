/**
 * Typography pairings and font metadata.
 *
 * Pure data: no network, no font is loaded here. Consumers pick a pairing, ask
 * for the Google Fonts URL of the styles actually used, and keep the fallback
 * stack. All families below are licensed under the SIL Open Font License, which
 * allows webfont embedding and redistribution inside the exported ZIP.
 */

export type FontRole = "display" | "heading" | "body" | "mono";

export type FontFace = {
  family: string;
  /** Google Fonts family slug (spaces as `+`), used to build the stylesheet URL. */
  googleFamily: string;
  weights: number[];
  fallback: string;
  subsets: string[];
  license: "OFL-1.1";
};

export type TypographyPairing = {
  id: string;
  name: string;
  description: string;
  display: string;
  heading: string;
  body: string;
  mono: string;
};

const OFL = ["latin", "latin-ext"];

export const FONTS: Record<string, FontFace> = {
  "Space Grotesk": { family: "Space Grotesk", googleFamily: "Space+Grotesk", weights: [400, 500, 700], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
  Inter: { family: "Inter", googleFamily: "Inter", weights: [400, 500, 600, 700], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
  Syne: { family: "Syne", googleFamily: "Syne", weights: [400, 600, 800], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
  "DM Sans": { family: "DM Sans", googleFamily: "DM+Sans", weights: [400, 500, 700], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
  "Playfair Display": { family: "Playfair Display", googleFamily: "Playfair+Display", weights: [400, 600, 800], fallback: "ui-serif, Georgia, serif", subsets: OFL, license: "OFL-1.1" },
  Manrope: { family: "Manrope", googleFamily: "Manrope", weights: [400, 500, 700], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
  "Cormorant Garamond": { family: "Cormorant Garamond", googleFamily: "Cormorant+Garamond", weights: [400, 500, 600], fallback: "ui-serif, Georgia, serif", subsets: OFL, license: "OFL-1.1" },
  Lato: { family: "Lato", googleFamily: "Lato", weights: [400, 700], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
  Sora: { family: "Sora", googleFamily: "Sora", weights: [400, 600, 700], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
  "IBM Plex Mono": { family: "IBM Plex Mono", googleFamily: "IBM+Plex+Mono", weights: [400, 500], fallback: "ui-monospace, SFMono-Regular, monospace", subsets: OFL, license: "OFL-1.1" },
  Outfit: { family: "Outfit", googleFamily: "Outfit", weights: [400, 500, 700], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
  "Space Mono": { family: "Space Mono", googleFamily: "Space+Mono", weights: [400, 700], fallback: "ui-monospace, SFMono-Regular, monospace", subsets: OFL, license: "OFL-1.1" },
  Unbounded: { family: "Unbounded", googleFamily: "Unbounded", weights: [400, 600, 800], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
  "DM Serif Display": { family: "DM Serif Display", googleFamily: "DM+Serif+Display", weights: [400], fallback: "ui-serif, Georgia, serif", subsets: OFL, license: "OFL-1.1" },
  Rajdhani: { family: "Rajdhani", googleFamily: "Rajdhani", weights: [400, 600, 700], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
  "Exo 2": { family: "Exo 2", googleFamily: "Exo+2", weights: [400, 500, 700], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
  Geist: { family: "Geist", googleFamily: "Geist", weights: [400, 500, 700], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
  "Geist Mono": { family: "Geist Mono", googleFamily: "Geist+Mono", weights: [400, 500], fallback: "ui-monospace, SFMono-Regular, monospace", subsets: OFL, license: "OFL-1.1" },
  "Bricolage Grotesque": { family: "Bricolage Grotesque", googleFamily: "Bricolage+Grotesque", weights: [400, 600, 800], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
  "Libre Baskerville": { family: "Libre Baskerville", googleFamily: "Libre+Baskerville", weights: [400, 700], fallback: "ui-serif, Georgia, serif", subsets: OFL, license: "OFL-1.1" },
  "Source Sans 3": { family: "Source Sans 3", googleFamily: "Source+Sans+3", weights: [400, 600], fallback: "ui-sans-serif, system-ui, sans-serif", subsets: OFL, license: "OFL-1.1" },
};

export const TYPOGRAPHY_PAIRINGS: TypographyPairing[] = [
  { id: "grotesk-inter", name: "Space Grotesk + Inter", description: "Technique mais lisible : titres géométriques, texte neutre.", display: "Space Grotesk", heading: "Space Grotesk", body: "Inter", mono: "IBM Plex Mono" },
  { id: "syne-dm", name: "Syne + DM Sans", description: "Studio créatif : display expressive, corps calme.", display: "Syne", heading: "Syne", body: "DM Sans", mono: "Space Mono" },
  { id: "playfair-manrope", name: "Playfair Display + Manrope", description: "Éditorial haut de gamme, contraste serif/sans.", display: "Playfair Display", heading: "Playfair Display", body: "Manrope", mono: "IBM Plex Mono" },
  { id: "cormorant-lato", name: "Cormorant Garamond + Lato", description: "Luxe classique, sérif fine et corps discret.", display: "Cormorant Garamond", heading: "Cormorant Garamond", body: "Lato", mono: "IBM Plex Mono" },
  { id: "sora-plex", name: "Sora + IBM Plex Mono", description: "Interface sci-fi, métadonnées monospace.", display: "Sora", heading: "Sora", body: "Sora", mono: "IBM Plex Mono" },
  { id: "outfit-spacemono", name: "Outfit + Space Mono", description: "Contemporain, accents rétro-futuristes.", display: "Outfit", heading: "Outfit", body: "DM Sans", mono: "Space Mono" },
  { id: "unbounded-inter", name: "Unbounded + Inter", description: "Impact maximal sur les titres, lecture sans friction.", display: "Unbounded", heading: "Unbounded", body: "Inter", mono: "Space Mono" },
  { id: "dmserif-dmsans", name: "DM Serif Display + DM Sans", description: "Famille unique, contraste serif/sans cohérent.", display: "DM Serif Display", heading: "DM Serif Display", body: "DM Sans", mono: "IBM Plex Mono" },
  { id: "rajdhani-exo", name: "Rajdhani + Exo 2", description: "Gaming / HUD, angles et condensé.", display: "Rajdhani", heading: "Rajdhani", body: "Exo 2", mono: "Space Mono" },
  { id: "geist-mono", name: "Geist + Geist Mono", description: "Ingénierie sobre, duo variable sans décalage.", display: "Geist", heading: "Geist", body: "Geist", mono: "Geist Mono" },
  { id: "bricolage-inter", name: "Bricolage Grotesque + Inter", description: "Éditorial contemporain, personnalité sans excentricité.", display: "Bricolage Grotesque", heading: "Bricolage Grotesque", body: "Inter", mono: "IBM Plex Mono" },
  { id: "baskerville-source", name: "Libre Baskerville + Source Sans 3", description: "Académique et institutionnel, très lisible.", display: "Libre Baskerville", heading: "Libre Baskerville", body: "Source Sans 3", mono: "IBM Plex Mono" },
];

export function fontFace(family: string): FontFace | undefined {
  return FONTS[family];
}

/**
 * Fonts actually referenced by a pairing, deduplicated: a pairing never asks
 * the browser for a family it does not render.
 */
export function pairingFonts(pairing: TypographyPairing): FontFace[] {
  const families = new Set([pairing.display, pairing.heading, pairing.body, pairing.mono]);
  return [...families].map((family) => FONTS[family]).filter((f): f is FontFace => Boolean(f));
}

/** Google Fonts stylesheet for the weights/subsets used by the pairing only. */
export function pairingFontsUrl(pairing: TypographyPairing): string {
  const families = pairingFonts(pairing)
    .map((font) => {
      const weights = [...new Set(font.weights)].sort((a, b) => a - b).join(";");
      const subsets = font.subsets.join(",");
      return `family=${font.googleFamily}:wght@${weights}&display=swap&subset=${subsets}`;
    })
    .join("&");
  return `https://fonts.googleapis.com/css2?${families}`;
}

/** CSS custom properties + stack, applied by the generated Pages site. */
export function pairingCssVariables(pairing: TypographyPairing): string {
  const stack = (family: string) => `${family}, ${FONTS[family]?.fallback ?? "sans-serif"}`;
  return [
    `--font-display: ${stack(pairing.display)};`,
    `--font-heading: ${stack(pairing.heading)};`,
    `--font-body: ${stack(pairing.body)};`,
    `--font-mono: ${stack(pairing.mono)};`,
  ].join("\n");
}
