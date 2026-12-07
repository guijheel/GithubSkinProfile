#!/usr/bin/env node
/**
 * Translation checker.
 *
 * Compares every locale against English (the reference), reports missing and
 * unused keys, duplicate JSON keys, interpolation mismatches and coverage.
 * Writes `i18n-report.json` and exits non-zero only on structural errors:
 * a missing key or a mismatched `{{variable}}` would ship a broken UI.
 *
 * Usage: node scripts/check-i18n.mjs [--allow-missing]
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const LOCALES_DIR = path.join(ROOT, "src/i18n/locales");
const SRC_DIR = path.join(ROOT, "src");
const REFERENCE = "en";
const allowMissing = process.argv.includes("--allow-missing");

const files = fs
  .readdirSync(LOCALES_DIR)
  .filter((file) => file.endsWith(".json"))
  .sort();

const locales = new Map();
for (const file of files) {
  const code = file.replace(/\.json$/, "");
  locales.set(code, JSON.parse(fs.readFileSync(path.join(LOCALES_DIR, file), "utf8")));
}

if (!locales.has(REFERENCE)) {
  console.error("Missing reference locale en.json");
  process.exit(1);
}

/** Minimal JSON walker that also detects duplicate keys (JSON.parse keeps the last). */
function findDuplicateKeys(text, label) {
  let index = 0;
  const duplicates = [];

  function skipWhitespace() {
    while (index < text.length && /\s/.test(text[index])) index += 1;
  }
  function parseString() {
    index += 1;
    let value = "";
    while (index < text.length && text[index] !== '"') {
      if (text[index] === "\\") {
        value += text[index + 1] ?? "";
        index += 2;
      } else {
        value += text[index];
        index += 1;
      }
    }
    index += 1;
    return value;
  }
  function parseValue(keyPath) {
    skipWhitespace();
    const char = text[index];
    if (char === "{") {
      parseObject(keyPath);
    } else if (char === "[") {
      index += 1;
      skipWhitespace();
      if (text[index] === "]") {
        index += 1;
        return;
      }
      while (index < text.length) {
        parseValue(keyPath);
        skipWhitespace();
        if (text[index] === ",") {
          index += 1;
          continue;
        }
        index += 1;
        break;
      }
    } else if (char === '"') {
      parseString();
    } else {
      while (index < text.length && !/[,\]}]/.test(text[index])) index += 1;
    }
  }
  function parseObject(keyPath) {
    index += 1;
    skipWhitespace();
    if (text[index] === "}") {
      index += 1;
      return;
    }
    const seen = new Set();
    while (index < text.length) {
      skipWhitespace();
      const key = parseString();
      const fullPath = [...keyPath, key].join(".");
      if (seen.has(key)) duplicates.push(`${label}:${fullPath}`);
      seen.add(key);
      skipWhitespace();
      index += 1; // ':'
      parseValue([...keyPath, key]);
      skipWhitespace();
      if (text[index] === ",") {
        index += 1;
        continue;
      }
      index += 1; // '}'
      return;
    }
  }

  parseValue([]);
  return duplicates;
}

function flatten(value, prefix = "", target = {}) {
  for (const [key, entry] of Object.entries(value)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      flatten(entry, fullKey, target);
    } else {
      target[fullKey] = entry;
    }
  }
  return target;
}

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;
function baseKey(key) {
  return key.replace(PLURAL_SUFFIX, "");
}

const variables = (value) => {
  const found = new Set();
  const pattern = /\{\{\s*([\w.]+)\s*\}\}/g;
  let match;
  while ((match = pattern.exec(String(value)))) found.add(match[1]);
  return [...found].sort();
};

const reference = flatten(locales.get(REFERENCE));
const referenceBases = new Map();
for (const [key, value] of Object.entries(reference)) {
  const base = baseKey(key);
  const current = referenceBases.get(base) ?? { forms: 0, vars: new Set() };
  current.forms += 1;
  for (const variable of variables(value)) current.vars.add(variable);
  referenceBases.set(base, current);
}
for (const entry of referenceBases.values()) entry.vars = [...entry.vars].sort();

// Keys referenced anywhere in the source (literal "namespace.key" strings).
const usedKeys = new Set();
function scanSource(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (["node_modules", ".next", "locales"].includes(entry.name)) continue;
      scanSource(fullPath);
    } else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      const content = fs.readFileSync(fullPath, "utf8");
      for (const match of content.matchAll(/["'`]((?:common|nav|topbar|a11y|dashboard|settings|auth|errors|error|notFound|footer|support|landing|meta)\.[\w.]+)["'`]/g)) {
        usedKeys.add(baseKey(match[1]));
      }
    }
  }
}
scanSource(SRC_DIR);

const report = {
  generatedAt: new Date().toISOString(),
  reference: REFERENCE,
  locales: {},
  duplicates: [],
  errors: [],
  warnings: [],
};

const unused = [...referenceBases.keys()].filter((key) => !usedKeys.has(baseKey(key)));
if (unused.length > 0) {
  report.warnings.push(`Unused keys (not referenced in src): ${unused.sort().join(", ")}`);
}

for (const [code, document] of locales) {
  const flat = flatten(document);
  const presentBases = new Set(Object.keys(flat).map(baseKey));
  const missing = [...referenceBases.keys()].filter((key) => !presentBases.has(key)).sort();

  const interpolation = [];
  for (const [key, entry] of Object.entries(flat)) {
    const base = baseKey(key);
    const expected = referenceBases.get(base);
    if (!expected) continue;
    const actual = variables(entry);
    if (actual.join(",") !== expected.vars.join(",")) {
      interpolation.push({ key, expected: expected.vars, actual });
    }
  }

  const extras = [...presentBases].filter((key) => !referenceBases.has(key)).sort();
  const translated = referenceBases.size - missing.length;
  const coverage = Math.round((translated / referenceBases.size) * 100);

  report.locales[code] = {
    keys: Object.keys(flat).length,
    coverage,
    missing,
    extras,
    interpolation,
  };
  report.duplicates.push(...findDuplicateKeys(fs.readFileSync(path.join(LOCALES_DIR, `${code}.json`), "utf8"), code));

  if (missing.length > 0) {
    const message = `${code}: ${missing.length} missing key(s): ${missing.slice(0, 8).join(", ")}${
      missing.length > 8 ? "…" : ""
    }`;
    if (allowMissing) report.warnings.push(message);
    else report.errors.push(message);
  }
  for (const mismatch of interpolation) {
    report.errors.push(
      `${code}:${mismatch.key} interpolation differs (expected {{${mismatch.expected.join("}}, {{")}}}` +
        `${mismatch.actual.length ? `, found {{${mismatch.actual.join("}}, {{")}}}` : ", found none"})`,
    );
  }
  if (extras.length > 0) {
    report.warnings.push(`${code}: ${extras.length} key(s) absent from English: ${extras.join(", ")}`);
  }
}

for (const duplicate of report.duplicates) {
  report.errors.push(`Duplicate key ${duplicate}`);
}

fs.writeFileSync(path.join(ROOT, "i18n-report.json"), `${JSON.stringify(report, null, 2)}\n`);

const rows = Object.entries(report.locales).map(([code, entry]) => ({
  locale: code,
  keys: entry.keys,
  coverage: `${entry.coverage}%`,
  missing: entry.missing.length,
  interpolation: entry.interpolation.length,
}));

console.table(rows);
if (report.warnings.length > 0) {
  console.warn("\nWarnings:");
  for (const warning of report.warnings) console.warn(`  ⚠ ${warning}`);
}
if (report.errors.length > 0) {
  console.error("\nErrors:");
  for (const error of report.errors) console.error(`  ✖ ${error}`);
  console.error(`\nReport written to i18n-report.json`);
  process.exit(1);
}

console.log(`\nAll ${locales.size} locales match the ${REFERENCE} reference. Report: i18n-report.json`);
