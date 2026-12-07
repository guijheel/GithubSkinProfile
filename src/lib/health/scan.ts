import type { DependencyVulnerability, OsvResult } from "@/lib/health/osv";
import type { RepoSnapshot, ScanMode } from "@/lib/health/fetch";

/**
 * Static Project Health scanner.
 *
 * Everything here runs on text: no repository code is executed, no dependency
 * is installed, no script is run. Checks that would require execution or a
 * deployed URL are reported as skipped rather than guessed.
 */

export type Severity = "critical" | "high" | "medium" | "low" | "info";
export type HealthCategory =
  | "security"
  | "dependencies"
  | "performance"
  | "quality"
  | "accessibility"
  | "seo"
  | "health";

export const CATEGORIES: Array<{
  id: HealthCategory;
  label: string;
  weight: number;
}> = [
  { id: "security", label: "Security", weight: 25 },
  { id: "dependencies", label: "Dependencies", weight: 15 },
  { id: "quality", label: "Code quality", weight: 20 },
  { id: "performance", label: "Performance", weight: 15 },
  { id: "accessibility", label: "Accessibility", weight: 10 },
  { id: "seo", label: "SEO", weight: 5 },
  { id: "health", label: "Repository health", weight: 10 },
];

export type HealthFinding = {
  id: string;
  ruleId: string;
  category: HealthCategory;
  severity: Severity;
  title: string;
  description: string;
  impact: string;
  recommendation: string;
  file?: string;
  line?: number;
  snippet?: string;
  effort: "low" | "medium" | "high";
  confidence: "high" | "medium" | "low";
  fixable: boolean;
  generatedFixPath?: string;
};

export type HealthCheck = {
  id: string;
  category: HealthCategory;
  label: string;
  status: "run" | "skipped";
  reason?: string;
};

export type CategoryScore = {
  category: HealthCategory;
  label: string;
  weight: number;
  score: number | null;
  coverage: number;
  findings: number;
  checksRun: number;
  checksSkipped: number;
};

export type HealthReport = {
  repository: {
    owner: string;
    name: string;
    url: string;
    private: boolean;
    defaultBranch: string;
    commitSha: string;
  };
  mode: ScanMode;
  scannedAt: string;
  durationMs: number;
  overall: number | null;
  coverage: number;
  categories: CategoryScore[];
  findings: HealthFinding[];
  checks: HealthCheck[];
  filesScanned: number;
  bytesScanned: number;
  truncated: boolean;
  dependencies: {
    total: number;
    osvStatus: OsvResult["status"];
    osvReason?: string;
    vulnerabilities: DependencyVulnerability[];
  };
  limits: string[];
};

export type DependencyScan = {
  total: number;
  osv: OsvResult;
};

const SEVERITY_DEDUCTION: Record<Severity, number> = {
  critical: 30,
  high: 18,
  medium: 8,
  low: 3,
  info: 0,
};

const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};

function maskValue(value: string) {
  if (value.length <= 6) return "••••";
  return `${value.slice(0, 4)}••••${value.slice(-2)} (${value.length} chars)`;
}

function maskSnippet(line: string) {
  return line
    .replace(/(ghp_|github_pat_|gho_|ghu_)[A-Za-z0-9_]{10,}/g, (match) => maskValue(match))
    .replace(/AKIA[0-9A-Z]{12,}/g, (match) => maskValue(match))
    .replace(/(-----BEGIN [A-Z ]*PRIVATE KEY-----)[\s\S]*/g, "$1 [redacted]")
    .replace(/(sk-[A-Za-z0-9]{16,})/g, (match) => maskValue(match))
    .replace(/(:\/\/[^:/\s]+:)([^@\s]+)(@)/g, (_match, prefix: string, secret: string, suffix: string) =>
      `${prefix}${maskValue(secret)}${suffix}`,
    )
    .replace(
      /(\b(?:password|passwd|secret|token|api[_-]?key|client[_-]?secret)\b\s*[:=]\s*["'])([^"']{4,})(["'])/gi,
      (_match, prefix: string, secret: string, suffix: string) => `${prefix}${maskValue(secret)}${suffix}`,
    )
    .slice(0, 220);
}

function isSource(path: string) {
  return /\.(ts|tsx|js|jsx|mjs|cjs|py|php|go|rb|rs|java)$/.test(path);
}

type TextRule = {
  id: string;
  category: HealthCategory;
  severity: Severity;
  title: string;
  description: string;
  impact: string;
  recommendation: string;
  effort: "low" | "medium" | "high";
  confidence: "high" | "medium" | "low";
  pattern: RegExp;
  include?: (path: string) => boolean;
  exclude?: (line: string) => boolean;
  secret?: boolean;
};

const TEXT_RULES: TextRule[] = [
  {
    id: "SEC001",
    category: "security",
    severity: "critical",
    title: "Private key committed",
    description: "A PEM private key block is present in the repository.",
    impact: "Anyone with read access can impersonate the key owner.",
    recommendation: "Revoke the key immediately, rotate it, and remove it from history.",
    effort: "medium",
    confidence: "high",
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/,
    secret: true,
  },
  {
    id: "SEC002",
    category: "security",
    severity: "critical",
    title: "GitHub token pattern committed",
    description: "The file contains a string shaped like a GitHub personal access token.",
    impact: "A leaked token can read or write repositories within its scopes.",
    recommendation: "Revoke the token, rotate it, and load it from an environment variable.",
    effort: "low",
    confidence: "high",
    pattern: /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
    secret: true,
  },
  {
    id: "SEC003",
    category: "security",
    severity: "critical",
    title: "AWS access key committed",
    description: "The file contains an AWS access key identifier.",
    impact: "Cloud resources can be accessed or modified.",
    recommendation: "Deactivate the key in IAM, rotate it, and use OIDC or environment variables.",
    effort: "low",
    confidence: "high",
    pattern: /\bAKIA[0-9A-Z]{16}\b/,
    secret: true,
  },
  {
    id: "SEC004",
    category: "security",
    severity: "critical",
    title: "OpenAI-style API key committed",
    description: "The file contains a string shaped like an `sk-` API key.",
    impact: "The key can be used to bill API calls to the owner.",
    recommendation: "Revoke the key and read it from a server-side environment variable.",
    effort: "low",
    confidence: "medium",
    pattern: /\bsk-[A-Za-z0-9]{20,}\b/,
    secret: true,
  },
  {
    id: "SEC005",
    category: "security",
    severity: "high",
    title: "Hardcoded credential",
    description: "A password, secret or API key is assigned a literal value.",
    impact: "Credentials stored in the repository survive forks and clones.",
    recommendation: "Move the value to an environment variable and rotate it.",
    effort: "medium",
    confidence: "medium",
    pattern: /\b(api[_-]?key|secret[_-]?key|access[_-]?token|password|passwd|client[_-]?secret)\b\s*[:=]\s*["'][^"']{10,}["']/i,
    exclude: (line) =>
      /process\.env|import\.meta\.env|YOUR_|example|placeholder|dummy|changeme|xxx|<[^>]+>|os\.environ/i.test(line),
    secret: true,
  },
  {
    id: "SEC006",
    category: "security",
    severity: "high",
    title: "Database URL with credentials",
    description: "A connection string contains an inline username and password.",
    impact: "Direct database access is possible from the repository.",
    recommendation: "Rotate the database password and use a secret manager.",
    effort: "low",
    confidence: "high",
    pattern: /\b(postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s]+:[^@\s]+@/,
    secret: true,
  },
  {
    id: "SEC007",
    category: "security",
    severity: "medium",
    title: "Firebase configuration with a client key",
    description: "A Firebase config exposes an API key in the client bundle.",
    impact: "Firebase web keys are public by design, but unrestricted keys can be abused.",
    recommendation: "Restrict the key by HTTP referrer and domain in Google Cloud Console.",
    effort: "low",
    confidence: "high",
    pattern: /apiKey\s*:\s*["']AIza[0-9A-Za-z_-]{20,}["']/,
    secret: true,
  },
  {
    id: "SEC008",
    category: "security",
    severity: "medium",
    title: "XSS surface: dangerouslySetInnerHTML",
    description: "Raw HTML is injected into the DOM.",
    impact: "Unsanitized content can execute scripts in the user's browser.",
    recommendation: "Sanitize with a strict allowlist (rehype-sanitize, DOMPurify) or render text.",
    effort: "medium",
    confidence: "high",
    pattern: /dangerouslySetInnerHTML/,
    include: isSource,
  },
  {
    id: "SEC009",
    category: "security",
    severity: "high",
    title: "SQL built by string concatenation",
    description: "A query string is assembled with interpolated values.",
    impact: "SQL injection if any value comes from a request.",
    recommendation: "Use parameterized queries or the ORM's tagged template.",
    effort: "medium",
    confidence: "medium",
    pattern: /\b(query|execute|raw)\s*\(\s*`[^`]*\$\{/,
    include: isSource,
  },
  {
    id: "SEC010",
    category: "security",
    severity: "high",
    title: "Dynamic code execution",
    description: "`eval` or `new Function` executes a string as code.",
    impact: "Arbitrary code execution if the input is user-controlled.",
    recommendation: "Remove dynamic evaluation; parse data instead.",
    effort: "medium",
    confidence: "high",
    pattern: /\beval\s*\(|new\s+Function\s*\(/,
    include: isSource,
  },
  {
    id: "SEC011",
    category: "security",
    severity: "high",
    title: "Shell command with interpolation",
    description: "A shell command is built from interpolated values.",
    impact: "Command injection if a value is user-controlled.",
    recommendation: "Use `execFile`/`spawn` with an argument array and validate input.",
    effort: "medium",
    confidence: "medium",
    pattern: /\b(exec|execSync|spawnSync)\s*\(\s*`[^`]*\$\{/,
    include: isSource,
  },
  {
    id: "SEC012",
    category: "security",
    severity: "medium",
    title: "Permissive CORS",
    description: "CORS accepts any origin.",
    impact: "Any website can read authenticated responses if cookies are sent.",
    recommendation: "Allowlist explicit origins and avoid credentials with a wildcard.",
    effort: "low",
    confidence: "high",
    pattern: /(Access-Control-Allow-Origin["']?\s*[,:]\s*["']\*["']|origin\s*:\s*["']\*["'])/,
  },
  {
    id: "SEC013",
    category: "security",
    severity: "medium",
    title: "Cookie without protective flags",
    description: "A cookie is set without `httpOnly`, `secure` or `sameSite` nearby.",
    impact: "Session theft through XSS or plain HTTP.",
    recommendation: "Set `httpOnly: true`, `secure: true` and `sameSite: \"lax\"`.",
    effort: "low",
    confidence: "low",
    pattern: /(cookies?\.set|setCookie|res\.cookie)\s*\(/,
    exclude: (line) => /httpOnly|HttpOnly/i.test(line),
  },
  {
    id: "SEC014",
    category: "security",
    severity: "medium",
    title: "Potential open redirect",
    description: "A redirect target may come from a request parameter.",
    impact: "Attackers can use your domain to redirect users elsewhere.",
    recommendation: "Allowlist relative paths (`startsWith(\"/\")`) before redirecting.",
    effort: "low",
    confidence: "low",
    pattern: /\bredirect\s*\(\s*(?:searchParams|params|request\.(?:nextUrl|url)|query)\b/,
    include: isSource,
  },
  {
    id: "SEC015",
    category: "security",
    severity: "medium",
    title: "Token written to logs",
    description: "A token or secret is passed to a logging call.",
    impact: "Secrets end up in log aggregation systems.",
    recommendation: "Never log credentials; log an identifier instead.",
    effort: "low",
    confidence: "medium",
    pattern: /console\.(log|info|debug|error)\s*\([^)]*(token|secret|password|apiKey)/i,
    include: isSource,
  },
  {
    id: "SEC016",
    category: "security",
    severity: "high",
    title: "Secret exposed through a public environment variable",
    description: "A `NEXT_PUBLIC_` (or `VITE_`) variable has a secret-looking name.",
    impact: "The value is embedded in the client bundle and readable by anyone.",
    recommendation: "Rename it without the public prefix and read it server-side.",
    effort: "low",
    confidence: "medium",
    pattern: /\b(?:NEXT_PUBLIC|VITE)_[A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PRIVATE|SERVICE_ROLE)[A-Z0-9_]*\b/,
  },
  {
    id: "SEC017",
    category: "security",
    severity: "medium",
    title: "Server-side request with a variable URL",
    description: "A server fetch uses a URL that may be user-controlled.",
    impact: "SSRF can reach internal services if the URL is not validated.",
    recommendation: "Validate the URL scheme/host, block private IP ranges.",
    effort: "medium",
    confidence: "low",
    pattern: /\bfetch\s*\(\s*(?:url|target|href|next|imageUrl|uri)\b/,
    include: isSource,
  },
];

const SKIPPED_CHECKS: Array<{ id: string; category: HealthCategory; label: string; reason: string }> = [
  {
    id: "PERF-VITALS",
    category: "performance",
    label: "Core Web Vitals (LCP, INP, CLS, FCP, TTFB)",
    reason: "Needs a deployed URL and a headless browser. No Lighthouse run was performed.",
  },
  {
    id: "PERF-BUNDLE",
    category: "performance",
    label: "Real bundle size and code splitting",
    reason: "Requires a build of the project. Static analysis only lists configuration signals.",
  },
  {
    id: "A11Y-CONTRAST",
    category: "accessibility",
    label: "Colour contrast and rendered accessibility tree",
    reason: "Needs rendering. axe-core/Lighthouse were not executed.",
  },
  {
    id: "QUAL-DEADCODE",
    category: "quality",
    label: "Unused exports and dead code",
    reason: "Requires a full import graph or execution; a file not imported is not assumed unused.",
  },
  {
    id: "DEPS-UNUSED",
    category: "dependencies",
    label: "Unused or duplicated dependencies",
    reason: "Requires installing dependencies or resolving the full import graph.",
  },
  {
    id: "DEPS-AUDIT",
    category: "dependencies",
    label: "npm audit / pnpm audit",
    reason: "Would execute the project's package manager. OSV.dev is queried instead.",
  },
  {
    id: "SEC-BRANCH",
    category: "security",
    label: "Branch protection and repository secrets",
    reason: "Requires admin permissions and is not exposed by the read endpoints used.",
  },
  {
    id: "SEC-SAINT",
    category: "security",
    label: "Semgrep / CodeQL deep taint analysis",
    reason: "These engines are not enabled in this environment; regex rules are heuristic.",
  },
];

type Builder = {
  snapshot: RepoSnapshot;
  mode: ScanMode;
  deps: DependencyScan;
  findings: HealthFinding[];
  checks: HealthCheck[];
  seen: Set<string>;
};

function add(
  builder: Builder,
  finding: Omit<HealthFinding, "id"> & { id?: string },
) {
  const id = finding.id ?? `${finding.ruleId}:${finding.file ?? "repo"}:${finding.line ?? 0}`;
  if (builder.seen.has(id)) return;
  builder.seen.add(id);
  builder.findings.push({ ...finding, id });
}

function check(builder: Builder, category: HealthCategory, id: string, label: string) {
  builder.checks.push({ id, category, label, status: "run" });
}

function fileByPath(builder: Builder, path: string) {
  return builder.snapshot.files.find((file) => file.path === path);
}

function dependenciesOf(builder: Builder) {
  const manifest = fileByPath(builder, "package.json");
  if (!manifest) return null;
  try {
    return JSON.parse(manifest.content) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      scripts?: Record<string, string>;
    };
  } catch {
    return null;
  }
}

function hasFile(builder: Builder, pattern: RegExp) {
  return builder.snapshot.tree.some((entry) => pattern.test(entry.path));
}

export function scanRepository(input: {
  snapshot: RepoSnapshot;
  mode: ScanMode;
  dependencies: DependencyScan;
}): HealthReport {
  const startedAt = Date.now();
  const builder: Builder = {
    snapshot: input.snapshot,
    mode: input.mode,
    deps: input.dependencies,
    findings: [],
    checks: [],
    seen: new Set(),
  };

  const nextApp =
    Boolean(dependenciesOf(builder)?.dependencies?.next) ||
    hasFile(builder, /^(src\/)?app\/layout\.(tsx|jsx)$/);
  const sourceFiles = builder.snapshot.files.filter((file) => isSource(file.path));
  const testFiles = builder.snapshot.tree.filter((entry) =>
    /(\.|_)(test|spec)\.[a-z]+$|__tests__\//.test(entry.path),
  );

  /* ------------------------------ text rules ------------------------------ */
  for (const rule of TEXT_RULES) {
    check(builder, rule.category, rule.id, rule.title);
    for (const file of builder.snapshot.files) {
      if (rule.include && !rule.include(file.path)) continue;
      const lines = file.content.split(/\r?\n/);
      for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index] ?? "";
        if (line.length > 2_000) continue;
        const match = rule.pattern.exec(line);
        rule.pattern.lastIndex = 0;
        if (!match) continue;
        if (rule.exclude?.(line)) continue;
        add(builder, {
          ruleId: rule.id,
          category: rule.category,
          severity: rule.severity,
          title: rule.title,
          description: rule.description,
          impact: rule.impact,
          recommendation: rule.recommendation,
          file: file.path,
          line: index + 1,
          snippet: maskSnippet(line.trim()),
          effort: rule.effort,
          confidence: rule.confidence,
          fixable: rule.category === "health",
        });
        break;
      }
    }
  }

  /* ---------------------------- environment files ---------------------------- */
  check(builder, "security", "SEC-ENV", "Committed environment files");
  const envFiles = builder.snapshot.tree.filter(
    (entry) => /(^|\/)\.env(\.[\w.-]+)?$/.test(entry.path) && !/\.(example|sample|template)$/.test(entry.path),
  );
  for (const entry of envFiles) {
    add(builder, {
      ruleId: "SEC-ENV",
      category: "security",
      severity: "critical",
      title: "Environment file committed",
      description: `${entry.path} is tracked by Git. Its contents were not read into the report.`,
      impact: "Every secret in this file must be considered compromised.",
      recommendation: "Remove it from the index, add it to .gitignore, rotate the secrets.",
      file: entry.path,
      effort: "low",
      confidence: "high",
      fixable: false,
    });
  }

  check(builder, "security", "SEC-CSP", "Content-Security-Policy headers");
  // The policy can live in next.config static headers, in the middleware or in
  // a dedicated module: read all of them before deciding there is none.
  const cspFiles = ["next.config.ts", "next.config.js", "next.config.mjs", "src/middleware.ts", "src/lib/csp.ts"]
    .map((path) => fileByPath(builder, path))
    .filter((file) => file !== undefined);
  const cspSource = cspFiles.map((file) => file.content).join("\n");
  const scriptDirective = /script-src([^;"]*)/.exec(cspSource)?.[1] ?? "";
  if (!/Content-Security-Policy/i.test(cspSource)) {
    add(builder, {
      ruleId: "SEC-CSP",
      category: "security",
      severity: "medium",
      title: "No Content-Security-Policy header",
      description: "Neither next.config nor the middleware defines a CSP header.",
      impact: "XSS mitigations are weaker; inline script injection is not restricted.",
      recommendation: "Add a per-request CSP with an explicit `script-src` and `connect-src`.",
      file: cspFiles[0]?.path ?? "next.config.ts",
      effort: "medium",
      confidence: "high",
      fixable: false,
    });
  } else if (!/'nonce-/.test(scriptDirective)) {
    add(builder, {
      ruleId: "SEC-CSP",
      category: "security",
      severity: "medium",
      title: "CSP allows inline scripts",
      description: "`script-src` does not use a per-request nonce.",
      impact: "Any inline script injected into a page can run, which weakens the XSS barrier.",
      recommendation: "Generate a random nonce per request in the middleware and list it in `script-src`.",
      file: cspFiles[0]?.path ?? "next.config.ts",
      effort: "medium",
      confidence: "high",
      fixable: false,
    });
  }

  /* ------------------------------- gitignore ------------------------------- */
  check(builder, "health", "HEALTH-GITIGNORE", "Git ignore rules");
  const gitignore = fileByPath(builder, ".gitignore");
  if (!gitignore) {
    add(builder, {
      ruleId: "HEALTH-GITIGNORE",
      category: "health",
      severity: "high",
      title: ".gitignore is missing",
      description: "No .gitignore was found at the repository root.",
      impact: "node_modules, build output and .env files can be committed by mistake.",
      recommendation: "Add a .gitignore covering dependencies, build output and secrets.",
      file: ".gitignore",
      effort: "low",
      confidence: "high",
      fixable: true,
      generatedFixPath: ".gitignore",
    });
  } else if (!/(^|\n)\s*\.env/.test(gitignore.content)) {
    add(builder, {
      ruleId: "HEALTH-GITIGNORE-ENV",
      category: "health",
      severity: "medium",
      title: ".gitignore does not exclude .env files",
      description: "The .gitignore exists but does not mention `.env`.",
      impact: "A local secret file can be committed accidentally.",
      recommendation: "Add `.env`, `.env.local` and `.env.*.local`.",
      file: ".gitignore",
      effort: "low",
      confidence: "high",
      fixable: true,
      generatedFixPath: ".gitignore",
    });
  }

  /* ------------------------------- repository ------------------------------ */
  check(builder, "health", "HEALTH-README", "README presence");
  if (!hasFile(builder, /(^|\/)README(\.md|\.mdx)?$/i)) {
    add(builder, {
      ruleId: "HEALTH-README",
      category: "health",
      severity: "high",
      title: "README is missing",
      description: "No README was found at the repository root.",
      impact: "A project without a README cannot be evaluated or adopted.",
      recommendation: "Add a README with purpose, install, usage and stack.",
      effort: "medium",
      confidence: "high",
      fixable: false,
    });
  }

  check(builder, "health", "HEALTH-LICENSE", "License presence");
  if (!hasFile(builder, /(^|\/)LICENSE(\.[a-z]+)?$/i)) {
    add(builder, {
      ruleId: "HEALTH-LICENSE",
      category: "health",
      severity: "medium",
      title: "License is missing",
      description: "No license file was found.",
      impact: "Without a license, others cannot legally reuse the code.",
      recommendation: "Add a LICENSE file (MIT, Apache-2.0, …) matching your intent.",
      effort: "low",
      confidence: "high",
      fixable: false,
    });
  }

  check(builder, "health", "HEALTH-SECURITY-MD", "Security policy");
  if (!hasFile(builder, /(^|\/)SECURITY\.md$/i)) {
    add(builder, {
      ruleId: "HEALTH-SECURITY-MD",
      category: "health",
      severity: "low",
      title: "SECURITY.md is missing",
      description: "No security policy was found.",
      impact: "Researchers have no documented disclosure path.",
      recommendation: "Add SECURITY.md with a contact and a disclosure delay.",
      file: "SECURITY.md",
      effort: "low",
      confidence: "high",
      fixable: true,
      generatedFixPath: "SECURITY.md",
    });
  }

  check(builder, "health", "HEALTH-CONTRIBUTING", "Contribution guide");
  if (!hasFile(builder, /(^|\/)CONTRIBUTING\.md$/i)) {
    add(builder, {
      ruleId: "HEALTH-CONTRIBUTING",
      category: "health",
      severity: "low",
      title: "CONTRIBUTING.md is missing",
      description: "No contribution guide was found.",
      impact: "Contributors do not know how to set up or test the project.",
      recommendation: "Add CONTRIBUTING.md with setup, checks and PR expectations.",
      file: "CONTRIBUTING.md",
      effort: "low",
      confidence: "high",
      fixable: true,
      generatedFixPath: "CONTRIBUTING.md",
    });
  }

  check(builder, "health", "HEALTH-CI", "CI workflows");
  const workflows = builder.snapshot.tree.filter((entry) => /^\.github\/workflows\/.+\.ya?ml$/.test(entry.path));
  if (workflows.length === 0) {
    add(builder, {
      ruleId: "HEALTH-CI",
      category: "health",
      severity: "medium",
      title: "No CI workflow",
      description: "No GitHub Actions workflow was found.",
      impact: "Lint, type checks, tests and builds are not enforced on pull requests.",
      recommendation: "Add a workflow running install, lint, typecheck, test and build.",
      file: ".github/workflows/ci.yml",
      effort: "low",
      confidence: "high",
      fixable: true,
      generatedFixPath: ".github/workflows/ci.yml",
    });
  } else {
    for (const workflow of workflows) {
      const file = builder.snapshot.files.find((entry) => entry.path === workflow.path);
      if (!file) continue;
      if (/run:\s*npm install\b/.test(file.content)) {
        add(builder, {
          ruleId: "HEALTH-CI-INSTALL",
          category: "health",
          severity: "low",
          title: "CI uses `npm install`",
          description: "`npm install` can rewrite the lockfile and is not reproducible.",
          impact: "CI and local dependency trees can diverge.",
          recommendation: "Use `npm ci` (or `pnpm install --frozen-lockfile`).",
          file: workflow.path,
          effort: "low",
          confidence: "high",
          fixable: false,
        });
      }
    }
  }

  check(builder, "health", "HEALTH-DEPENDABOT", "Dependabot configuration");
  if (!hasFile(builder, /^\.github\/dependabot\.ya?ml$/)) {
    add(builder, {
      ruleId: "HEALTH-DEPENDABOT",
      category: "health",
      severity: "low",
      title: "Dependabot is not configured",
      description: "No .github/dependabot.yml was found.",
      impact: "Dependency updates and security patches are manual.",
      recommendation: "Add a Dependabot config for npm and GitHub Actions.",
      file: ".github/dependabot.yml",
      effort: "low",
      confidence: "high",
      fixable: true,
      generatedFixPath: ".github/dependabot.yml",
    });
  }

  check(builder, "health", "HEALTH-TESTS", "Automated tests");
  if (sourceFiles.length >= 8 && testFiles.length === 0) {
    add(builder, {
      ruleId: "HEALTH-TESTS",
      category: "health",
      severity: "medium",
      title: "No automated test file",
      description: `${sourceFiles.length} source files were scanned, no test file was found.`,
      impact: "Regressions are only caught by manual verification.",
      recommendation: "Add at least one focused test for the riskiest module.",
      effort: "medium",
      confidence: "high",
      fixable: false,
    });
  }

  check(builder, "health", "HEALTH-DOCKER", "Dockerfile practices");
  const dockerfile = fileByPath(builder, "Dockerfile");
  if (dockerfile) {
    if (!/^\s*USER\s+\S+/m.test(dockerfile.content)) {
      add(builder, {
        ruleId: "HEALTH-DOCKER-ROOT",
        category: "health",
        severity: "medium",
        title: "Dockerfile runs as root",
        description: "No `USER` instruction was found.",
        impact: "A container compromise runs with root privileges.",
        recommendation: "Create a non-root user and switch with `USER`.",
        file: "Dockerfile",
        effort: "low",
        confidence: "high",
        fixable: false,
      });
    }
    if (/FROM\s+\S+:latest/m.test(dockerfile.content)) {
      add(builder, {
        ruleId: "HEALTH-DOCKER-LATEST",
        category: "health",
        severity: "low",
        title: "Docker base image uses `:latest`",
        description: "The base image tag is not pinned.",
        impact: "Builds are not reproducible.",
        recommendation: "Pin a minor version or a digest.",
        file: "Dockerfile",
        effort: "low",
        confidence: "high",
        fixable: false,
      });
    }
  }

  /* ------------------------------- quality -------------------------------- */
  check(builder, "quality", "QUAL-ANY", "TypeScript escape hatches");
  let anyCount = 0;
  let tsIgnoreCount = 0;
  let consoleCount = 0;
  let emptyCatch = 0;
  let todoCount = 0;
  const longFiles: Array<{ path: string; lines: number }> = [];

  for (const file of sourceFiles) {
    const lines = file.content.split(/\r?\n/);
    if (lines.length > 800) longFiles.push({ path: file.path, lines: lines.length });
    for (const line of lines) {
      anyCount += (line.match(/:\s*any\b|as\s+any\b|<any>/g) ?? []).length;
      if (/@ts-(ignore|expect-error)/.test(line)) tsIgnoreCount += 1;
      if (/console\.(log|debug|info)\(/.test(line)) consoleCount += 1;
      if (/catch\s*(\([^)]*\))?\s*\{\s*\}/.test(line)) emptyCatch += 1;
      if (/\b(TODO|FIXME|HACK)\b/.test(line)) todoCount += 1;
    }
  }

  if (anyCount > 0) {
    add(builder, {
      ruleId: "QUAL-ANY",
      category: "quality",
      severity: anyCount > 12 ? "medium" : "low",
      title: `${anyCount} use(s) of \`any\``,
      description: "TypeScript's `any` disables type checking at that point.",
      impact: "Runtime errors can slip through the compiler.",
      recommendation: "Replace with `unknown` plus a narrow, or a precise type.",
      effort: "medium",
      confidence: "high",
      fixable: false,
    });
  }
  if (tsIgnoreCount > 0) {
    add(builder, {
      ruleId: "QUAL-TS-IGNORE",
      category: "quality",
      severity: "medium",
      title: `${tsIgnoreCount} suppressed type error(s)`,
      description: "`@ts-ignore`/`@ts-expect-error` bypass the compiler.",
      impact: "Silenced errors become runtime failures.",
      recommendation: "Fix the underlying type or document why it is impossible.",
      effort: "medium",
      confidence: "high",
      fixable: false,
    });
  }
  if (emptyCatch > 0) {
    add(builder, {
      ruleId: "QUAL-EMPTY-CATCH",
      category: "quality",
      severity: "medium",
      title: `${emptyCatch} empty catch block(s)`,
      description: "Errors are swallowed without handling.",
      impact: "Failures become invisible and unrecoverable.",
      recommendation: "Log with context or rethrow a typed error.",
      effort: "low",
      confidence: "high",
      fixable: false,
    });
  }
  if (consoleCount > 8) {
    add(builder, {
      ruleId: "QUAL-CONSOLE",
      category: "quality",
      severity: "low",
      title: `${consoleCount} console statement(s)`,
      description: "Debug logging is left in the source.",
      impact: "Noise in production logs, and possible data leakage.",
      recommendation: "Use a logger with levels and remove debug calls.",
      effort: "low",
      confidence: "high",
      fixable: false,
    });
  }
  if (todoCount > 10) {
    add(builder, {
      ruleId: "QUAL-TODO",
      category: "quality",
      severity: "low",
      title: `${todoCount} TODO/FIXME markers`,
      description: "Unfinished work is tracked in comments.",
      impact: "Hidden tasks are lost over time.",
      recommendation: "Move them to issues.",
      effort: "low",
      confidence: "high",
      fixable: false,
    });
  }
  for (const file of longFiles.slice(0, 5)) {
    add(builder, {
      ruleId: "QUAL-LONG-FILE",
      category: "quality",
      severity: "low",
      title: `Large file: ${file.path}`,
      description: `${file.lines} lines in one file.`,
      impact: "Harder to review, test and reason about.",
      recommendation: "Split by responsibility when you next touch it.",
      file: file.path,
      effort: "high",
      confidence: "high",
      fixable: false,
    });
  }

  // Duplicate blocks: 8 consecutive normalized lines hashed across files.
  check(builder, "quality", "QUAL-DUP", "Duplicated code blocks");
  const shingles = new Map<string, string[]>();
  for (const file of sourceFiles) {
    const lines = file.content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !/^\/\/|^\*|^\/\*/.test(line));
    for (let index = 0; index + 8 <= lines.length; index += 1) {
      const block = lines.slice(index, index + 8).join("\n");
      if (block.length < 120) continue;
      const existing = shingles.get(block) ?? [];
      existing.push(file.path);
      shingles.set(block, existing);
    }
  }
  const duplicates = Array.from(shingles.entries()).filter(([, paths]) => new Set(paths).size > 1);
  if (duplicates.length > 0) {
    add(builder, {
      ruleId: "QUAL-DUP",
      category: "quality",
      severity: duplicates.length > 4 ? "medium" : "low",
      title: `${duplicates.length} duplicated 8-line block(s)`,
      description: "Identical normalized blocks appear in more than one file.",
      impact: "A fix must be repeated everywhere, which invites drift.",
      recommendation: "Extract the shared block into a module.",
      effort: "medium",
      confidence: "medium",
      fixable: false,
    });
  }

  /* ------------------------------ performance ------------------------------ */
  check(builder, "performance", "PERF-ASSETS", "Large binary assets");
  const heavyAssets = builder.snapshot.tree.filter(
    (entry) =>
      /\.(png|jpe?g|gif|webp|avif|mp4|mov|woff2?|ttf)$/i.test(entry.path) &&
      (entry.size ?? 0) > 400_000,
  );
  for (const asset of heavyAssets.slice(0, 8)) {
    add(builder, {
      ruleId: "PERF-ASSETS",
      category: "performance",
      severity: (asset.size ?? 0) > 1_500_000 ? "high" : "medium",
      title: `Heavy asset: ${asset.path}`,
      description: `${Math.round((asset.size ?? 0) / 1024)} KB committed in the repository.`,
      impact: "Slower clones and page loads; bandwidth cost.",
      recommendation: "Compress, convert to WebP/AVIF, or serve from a CDN.",
      file: asset.path,
      effort: "low",
      confidence: "high",
      fixable: false,
    });
  }

  check(builder, "performance", "PERF-NEXT-IMAGE", "Next.js image optimisation");
  const rawImg = sourceFiles.filter((file) => /<img\s/.test(file.content)).length;
  if (nextApp && rawImg > 0) {
    add(builder, {
      ruleId: "PERF-NEXT-IMAGE",
      category: "performance",
      severity: "low",
      title: `${rawImg} file(s) use a raw <img> tag`,
      description: "Next.js was detected, but plain `<img>` elements are used.",
      impact: "No automatic resizing, lazy loading or modern format negotiation.",
      recommendation: "Use `next/image`, or document why the raw tag is required.",
      effort: "medium",
      confidence: "medium",
      fixable: false,
    });
  }

  check(builder, "performance", "PERF-CLIENT", "Client component ratio");
  const clientFiles = sourceFiles.filter((file) => /^\s*["']use client["']/m.test(file.content)).length;
  if (sourceFiles.length >= 10 && clientFiles / sourceFiles.length > 0.5) {
    add(builder, {
      ruleId: "PERF-CLIENT",
      category: "performance",
      severity: "low",
      title: `${clientFiles}/${sourceFiles.length} files are client components`,
      description: "More than half of the scanned source files start with `use client`.",
      impact: "More JavaScript shipped, less server rendering.",
      recommendation: "Keep `use client` at the leaves; move data access to server components.",
      effort: "medium",
      confidence: "medium",
      fixable: false,
    });
  }

  check(builder, "performance", "PERF-SYNC-IO", "Synchronous I/O in server code");
  if (sourceFiles.some((file) => /(readFileSync|writeFileSync|execSync)\s*\(/.test(file.content))) {
    add(builder, {
      ruleId: "PERF-SYNC-IO",
      category: "performance",
      severity: "low",
      title: "Synchronous I/O detected",
      description: "Blocking fs or exec calls were found in source files.",
      impact: "Blocks the event loop under concurrent requests.",
      recommendation: "Use the promise API or a worker for heavy work.",
      effort: "medium",
      confidence: "medium",
      fixable: false,
    });
  }

  /* ----------------------------- accessibility ---------------------------- */
  check(builder, "accessibility", "A11Y-IMG-ALT", "Image alt attributes");
  for (const file of sourceFiles.filter((entry) => /\.(tsx|jsx|html)$/.test(entry.path))) {
    const lines = file.content.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (!/<img\b/.test(line)) return;
      if (/\balt\s*=/.test(line)) return;
      if (line.includes("aria-hidden=\"true\"") || line.includes("role=\"presentation\"")) return;
      add(builder, {
        ruleId: "A11Y-IMG-ALT",
        category: "accessibility",
        severity: "medium",
        title: "<img> without alt text",
        description: "An image has no alt attribute.",
        impact: "Screen readers announce nothing useful; SEO loses context.",
        recommendation: "Add a descriptive `alt`, or `alt=\"\"` with `aria-hidden` if decorative.",
        file: file.path,
        line: index + 1,
        snippet: maskSnippet(line.trim()),
        effort: "low",
        confidence: "high",
        fixable: false,
      });
    });
  }

  check(builder, "accessibility", "A11Y-INPUT-LABEL", "Form labels");
  for (const file of sourceFiles.filter((entry) => /\.(tsx|jsx)$/.test(entry.path))) {
    const lines = file.content.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (!/<input\b/.test(line)) return;
      if (/type=["'](hidden|submit|button)["']/.test(line)) return;
      if (/aria-label|aria-labelledby|\bid=/.test(line)) return;
      add(builder, {
        ruleId: "A11Y-INPUT-LABEL",
        category: "accessibility",
        severity: "low",
        title: "Input without label",
        description: "An `<input>` has no `id`, `aria-label` or `aria-labelledby`.",
        impact: "Assistive technology cannot name the field.",
        recommendation: "Associate a `<label htmlFor>` or add `aria-label`.",
        file: file.path,
        line: index + 1,
        snippet: maskSnippet(line.trim()),
        effort: "low",
        confidence: "medium",
        fixable: false,
      });
    });
  }

  check(builder, "accessibility", "A11Y-REDUCED-MOTION", "prefers-reduced-motion");
  const animatedFiles = sourceFiles.filter((file) => /(animate-|framer-motion|@keyframes)/.test(file.content));
  if (animatedFiles.length > 0) {
    const respects = builder.snapshot.files.some((file) => /prefers-reduced-motion/.test(file.content));
    if (!respects) {
      add(builder, {
        ruleId: "A11Y-REDUCED-MOTION",
        category: "accessibility",
        severity: "medium",
        title: "Animations ignore prefers-reduced-motion",
        description: `${animatedFiles.length} file(s) use animations, no reduced-motion guard was found.`,
        impact: "Motion-sensitive users cannot disable animations.",
        recommendation: "Wrap animations in `@media (prefers-reduced-motion: no-preference)`.",
        effort: "low",
        confidence: "medium",
        fixable: false,
      });
    }
  }

  /* ---------------------------------- SEO --------------------------------- */
  check(builder, "seo", "SEO-METADATA", "Page metadata");
  if (nextApp) {
    const layout = builder.snapshot.files.find((file) => /^(src\/)?app\/layout\.(tsx|jsx)$/.test(file.path));
    if (layout) {
      if (!/title\s*:/i.test(layout.content)) {
        add(builder, {
          ruleId: "SEO-TITLE",
          category: "seo",
          severity: "high",
          title: "No page title",
          description: "The root layout does not define `title` metadata.",
          impact: "Search results and browser tabs have no meaningful title.",
          recommendation: "Export `metadata.title` with a descriptive template.",
          file: layout.path,
          effort: "low",
          confidence: "medium",
          fixable: false,
        });
      }
      if (!/description\s*:/i.test(layout.content)) {
        add(builder, {
          ruleId: "SEO-DESCRIPTION",
          category: "seo",
          severity: "medium",
          title: "No meta description",
          description: "The root layout does not define `description` metadata.",
          impact: "Search engines generate their own excerpt.",
          recommendation: "Add a one-sentence `metadata.description`.",
          file: layout.path,
          effort: "low",
          confidence: "medium",
          fixable: false,
        });
      }
      if (!/openGraph/i.test(layout.content)) {
        add(builder, {
          ruleId: "SEO-OG",
          category: "seo",
          severity: "low",
          title: "No Open Graph metadata",
          description: "No `openGraph` block was found in the root layout.",
          impact: "Shared links have no preview card.",
          recommendation: "Add `openGraph` with title, description and image.",
          file: layout.path,
          effort: "low",
          confidence: "medium",
          fixable: false,
        });
      }
    }
  }
  check(builder, "seo", "SEO-FILES", "sitemap and robots");
  if (!hasFile(builder, /(^|\/)(sitemap\.(ts|js|xml)|sitemap_index\.xml)$/)) {
    add(builder, {
      ruleId: "SEO-SITEMAP",
      category: "seo",
      severity: "low",
      title: "No sitemap",
      description: "No sitemap file was found.",
      impact: "Crawlers discover pages slowly.",
      recommendation: "Add `app/sitemap.ts` or a static sitemap.",
      effort: "low",
      confidence: "high",
      fixable: false,
    });
  }
  if (!hasFile(builder, /(^|\/)robots\.(txt|ts|js)$/)) {
    add(builder, {
      ruleId: "SEO-ROBOTS",
      category: "seo",
      severity: "low",
      title: "No robots.txt",
      description: "No robots file was found.",
      impact: "Crawl rules cannot be expressed.",
      recommendation: "Add `app/robots.ts` or `public/robots.txt`.",
      effort: "low",
      confidence: "high",
      fixable: false,
    });
  }

  /* ------------------------------ dependencies ---------------------------- */
  check(builder, "dependencies", "DEPS-LOCKFILE", "Lockfile presence");
  if (dependenciesOf(builder) && !hasFile(builder, /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb)$/)) {
    add(builder, {
      ruleId: "DEPS-LOCKFILE",
      category: "dependencies",
      severity: "medium",
      title: "No lockfile",
      description: "package.json exists without a lockfile.",
      impact: "Installs are not reproducible and can silently take new versions.",
      recommendation: "Commit the lockfile generated by your package manager.",
      effort: "low",
      confidence: "high",
      fixable: false,
    });
  }

  const osv = builder.deps.osv;
  const vulnerabilityFindings: Array<{
    id: string;
    package: string;
    severity: "critical" | "high" | "medium" | "low";
    summary: string;
    url: string;
  }> = osv.vulnerabilities.map((vulnerability) => ({
    id: vulnerability.id,
    package: vulnerability.package,
    severity: vulnerability.severity,
    summary: vulnerability.summary,
    url: vulnerability.url,
  }));

  if (osv.status === "skipped" || osv.status === "failed") {
    builder.checks.push({
      id: "DEPS-OSV",
      category: "dependencies",
      label: "Dependency vulnerabilities (OSV.dev)",
      status: "skipped",
      reason: osv.reason,
    });
  } else {
    check(builder, "dependencies", "DEPS-OSV", "Dependency vulnerabilities (OSV.dev)");
  }

  for (const vulnerability of vulnerabilityFindings) {
    add(builder, {
      ruleId: "DEPS-OSV",
      category: "dependencies",
      severity: vulnerability.severity,
      title: `${vulnerability.package}: ${vulnerability.id}`,
      description: vulnerability.summary,
      impact: "A published advisory affects a dependency pinned in this repository.",
      recommendation: `Update ${vulnerability.package}. Review the advisory before upgrading a major version.`,
      effort: "medium",
      confidence: "high",
      fixable: false,
      file: undefined,
    });
  }

  /* ------------------------------- coverage ------------------------------- */
  for (const skipped of SKIPPED_CHECKS) {
    builder.checks.push({ ...skipped, status: "skipped" });
  }

  const categories: CategoryScore[] = CATEGORIES.map((category) => {
    const checks = builder.checks.filter((entry) => entry.category === category.id);
    const checksRun = checks.filter((entry) => entry.status === "run").length;
    const checksSkipped = checks.filter((entry) => entry.status === "skipped").length;
    const findings = builder.findings.filter((entry) => entry.category === category.id);
    const deduction = findings.reduce((total, finding) => total + SEVERITY_DEDUCTION[finding.severity], 0);
    const score = checksRun === 0 ? null : Math.max(0, Math.min(100, 100 - deduction));
    return {
      category: category.id,
      label: category.label,
      weight: category.weight,
      score,
      coverage: checks.length === 0 ? 0 : Math.round((checksRun / checks.length) * 100),
      findings: findings.length,
      checksRun,
      checksSkipped,
    };
  });

  const scored = categories.filter((entry) => entry.score !== null);
  const weightTotal = scored.reduce((total, entry) => total + entry.weight, 0);
  const overall =
    weightTotal === 0
      ? null
      : Math.round(
          scored.reduce((total, entry) => total + (entry.score ?? 0) * entry.weight, 0) / weightTotal,
        );

  const totalChecks = builder.checks.length;
  const totalRun = builder.checks.filter((entry) => entry.status === "run").length;

  builder.findings.sort(
    (left, right) =>
      SEVERITY_ORDER[left.severity] - SEVERITY_ORDER[right.severity] ||
      left.category.localeCompare(right.category) ||
      (left.file ?? "").localeCompare(right.file ?? ""),
  );

  return {
    repository: {
      owner: builder.snapshot.owner,
      name: builder.snapshot.name,
      url: builder.snapshot.url,
      private: builder.snapshot.private,
      defaultBranch: builder.snapshot.defaultBranch,
      commitSha: builder.snapshot.commitSha,
    },
    mode: builder.mode,
    scannedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    overall,
    coverage: totalChecks === 0 ? 0 : Math.round((totalRun / totalChecks) * 100),
    categories,
    findings: builder.findings.slice(0, 300),
    checks: builder.checks,
    filesScanned: builder.snapshot.files.length,
    bytesScanned: builder.snapshot.bytes,
    truncated: builder.snapshot.truncatedFiles || builder.snapshot.truncatedTree,
    dependencies: {
      total: builder.deps.total,
      osvStatus: osv.status,
      osvReason: osv.reason,
      vulnerabilities: osv.vulnerabilities,
    },
    limits: [
      "Static analysis only: no repository code was executed and no dependency was installed.",
      "Regex rules can produce false positives. Every finding shows its file and line so it can be verified.",
      "Core Web Vitals, bundle size and colour contrast require a running deployment and were not measured.",
      "Dependency advisories come from OSV.dev, not from a local npm/pnpm audit.",
      "Branch protection, repository secrets and private contribution data are not readable with the endpoints used.",
      builder.snapshot.truncatedFiles
        ? `File coverage was truncated: ${builder.snapshot.files.length} files scanned.`
        : `All selected files were scanned (${builder.snapshot.files.length}).`,
    ],
  };
}

export function reportToMarkdown(report: HealthReport) {
  const lines: string[] = [
    `# Project Health report — ${report.repository.owner}/${report.repository.name}`,
    "",
    `- Commit: \`${report.repository.commitSha}\``,
    `- Scanned: ${report.scannedAt}`,
    `- Mode: ${report.mode}`,
    `- Files scanned: ${report.filesScanned}`,
    `- Coverage: ${report.coverage}%`,
    `- Overall: ${report.overall === null ? "not scored" : `${report.overall}/100`}`,
    "",
    "## Scores",
    "",
    "| Category | Score | Coverage | Findings |",
    "| --- | --- | --- | --- |",
    ...report.categories.map(
      (category) =>
        `| ${category.label} | ${category.score === null ? "—" : `${category.score}/100`} | ${category.coverage}% | ${category.findings} |`,
    ),
    "",
    "## Findings",
    "",
  ];

  if (report.findings.length === 0) {
    lines.push("No finding was detected by the executed checks.");
  }

  for (const severity of ["critical", "high", "medium", "low", "info"] as const) {
    const findings = report.findings.filter((finding) => finding.severity === severity);
    if (findings.length === 0) continue;
    lines.push(`### ${severity.toUpperCase()} (${findings.length})`, "");
    for (const finding of findings) {
      const location = finding.file
        ? ` — \`${finding.file}\`${finding.line ? `:${finding.line}` : ""}`
        : "";
      lines.push(
        `- **${finding.ruleId}** ${finding.title}${location}`,
        `  - ${finding.recommendation} (effort: ${finding.effort}, confidence: ${finding.confidence})`,
      );
      if (finding.snippet) lines.push(`  - Evidence: \`${finding.snippet}\``);
    }
    lines.push("");
  }

  lines.push("## Checks not executed", "");
  for (const checkEntry of report.checks.filter((entry) => entry.status === "skipped")) {
    lines.push(`- ${checkEntry.label}: ${checkEntry.reason ?? "skipped"}`);
  }

  lines.push("", "## Limits", "");
  for (const limit of report.limits) lines.push(`- ${limit}`);

  return lines.join("\n");
}
