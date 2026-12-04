/**
 * Version policy and migrations for the universal theme JSON contract.
 *
 * - The current format is 1.1.0 (adds `layout` and `animations`).
 * - Every 1.x document is accepted; unknown fields are ignored and the output
 *   is canonicalized to the current version. 1.0.0 documents remain valid: the
 *   new sections fall back to their defaults.
 * - A document without `schemaVersion` is treated as 1.0.0 (legacy exports).
 * - Early beta documents (0.x) are migrated from known legacy aliases.
 * - A future major (2.x+) is rejected because its semantics cannot be guessed.
 */

export const THEME_SCHEMA_VERSION = "1.1.0";
export const THEME_SUPPORTED_MAJOR = 1;
const CURRENT_MINOR = Number(THEME_SCHEMA_VERSION.split(".")[1] ?? 0);

export type ThemeCompatResult =
  | {
      ok: true;
      value: Record<string, unknown>;
      migratedFrom: string | null;
      warnings: string[];
    }
  | { ok: false; error: string };

const LEGACY_COLOR_KEYS: Record<string, string> = {
  bg: "background",
  backgroundSecondary: "surface",
  surfaceSecondary: "surface",
  fg: "text",
  textPrimary: "text",
  textSecondary: "muted",
  borderColor: "border",
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function migrateLegacyBeta(input: Record<string, unknown>) {
  const colors = asRecord(input.colors);
  const normalizedColors: Record<string, unknown> = { ...colors };
  for (const [legacy, canonical] of Object.entries(LEGACY_COLOR_KEYS)) {
    if (normalizedColors[canonical] === undefined && normalizedColors[legacy] !== undefined) {
      normalizedColors[canonical] = normalizedColors[legacy];
    }
    delete normalizedColors[legacy];
  }

  const typography = asRecord(input.typography);
  if (typography.fontFamily === undefined && typeof typography.font === "string") {
    typography.fontFamily = typography.font;
  }
  delete typography.font;

  const components = asRecord(input.components);
  if (components.borderRadius === undefined && components.radius !== undefined) {
    components.borderRadius = components.radius;
  }
  if (components.shadows === undefined && components.shadow !== undefined) {
    components.shadows = components.shadow;
  }
  if (components.gradients === undefined && components.gradient !== undefined) {
    components.gradients = components.gradient;
  }
  delete components.radius;
  delete components.shadow;
  delete components.gradient;

  return {
    ...input,
    schemaVersion: THEME_SCHEMA_VERSION,
    colors: normalizedColors,
    typography,
    components,
  };
}

/**
 * Normalizes a theme document before validation. This is the single entry point
 * used by imports, exports and database reads.
 */
export function migrateThemeInput(value: unknown): ThemeCompatResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, error: "The theme must be a JSON object." };
  }

  const input = { ...(value as Record<string, unknown>) };
  const warnings: string[] = [];
  const rawVersion = input.schemaVersion;

  if (rawVersion === undefined || rawVersion === null || rawVersion === "") {
    warnings.push(`Missing schemaVersion; assumed ${THEME_SCHEMA_VERSION}.`);
    input.schemaVersion = THEME_SCHEMA_VERSION;
  }

  if (typeof input.schemaVersion !== "string") {
    return { ok: false, error: "schemaVersion must be a string such as 1.0.0." };
  }

  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(input.schemaVersion.trim());
  if (!match) {
    return {
      ok: false,
      error: `Invalid schemaVersion "${input.schemaVersion}". Use semantic versioning, e.g. 1.0.0.`,
    };
  }

  const major = Number(match[1]);
  const minor = Number(match[2]);

  if (major === 0) {
    return {
      ok: true,
      value: migrateLegacyBeta(input),
      migratedFrom: input.schemaVersion,
      warnings: [...warnings, `Migrated a beta (0.x) theme to schema ${THEME_SCHEMA_VERSION}.`],
    };
  }

  if (major !== THEME_SUPPORTED_MAJOR) {
    return {
      ok: false,
      error: `Theme schema ${major}.x is not supported. This app reads 1.x themes and exports ${THEME_SCHEMA_VERSION}.`,
    };
  }

  if (minor > CURRENT_MINOR) {
    warnings.push(
      `Theme schema ${input.schemaVersion} is newer than ${THEME_SCHEMA_VERSION}; unknown fields were ignored.`,
    );
  }

  if (minor < CURRENT_MINOR) {
    warnings.push(
      `Theme schema ${input.schemaVersion} was upgraded to ${THEME_SCHEMA_VERSION}; new sections use their defaults.`,
    );
  }

  return {
    ok: true,
    value: { ...input, schemaVersion: THEME_SCHEMA_VERSION },
    migratedFrom:
      input.schemaVersion === THEME_SCHEMA_VERSION ? null : input.schemaVersion,
    warnings,
  };
}
