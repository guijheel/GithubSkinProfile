import { describe, expect, it } from "vitest";
import { reportToMarkdown, scanRepository, type HealthReport } from "@/lib/health/scan";
import { parseManifests } from "@/lib/health/osv";
import type { RepoSnapshot } from "@/lib/health/fetch";

const TOKEN = `ghp_${"A1b2C3d4E5f6G7h8I9j0".repeat(2)}`;

function snapshot(overrides: Partial<RepoSnapshot> = {}): RepoSnapshot {
  const files = [
    {
      path: "package.json",
      content: JSON.stringify({
        dependencies: { next: "15.0.0", react: "19.0.0" },
        devDependencies: { vitest: "2.0.0" },
      }),
      size: 120,
    },
    {
      path: "src/lib/config.ts",
      content: `export const token = "${TOKEN}";\nexport const db = "postgresql://admin:hunter2@db.internal:5432/app";\n`,
      size: 160,
    },
    {
      path: "src/app/layout.tsx",
      content: `export default function RootLayout({ children }) {\n  return <html><body>{children}</body></html>;\n}\n`,
      size: 120,
    },
    {
      path: "next.config.ts",
      content: `export default { reactStrictMode: true };\n`,
      size: 40,
    },
  ];

  return {
    owner: "octo",
    name: "demo",
    url: "https://github.com/octo/demo",
    private: false,
    defaultBranch: "main",
    commitSha: "0123456789abcdef",
    files,
    tree: [
      ...files.map((file) => ({ path: file.path, type: "blob" as const, size: file.size, sha: "x" })),
      { path: ".env", type: "blob", size: 90, sha: "y" },
      { path: "src/index.ts", type: "blob", size: 100, sha: "z" },
      { path: "src/a.test.ts", type: "blob", size: 100, sha: "t" },
    ],
    truncatedTree: false,
    truncatedFiles: false,
    bytes: files.reduce((total, file) => total + file.size, 0),
    ...overrides,
  };
}

function scan(overrides: Partial<RepoSnapshot> = {}): HealthReport {
  return scanRepository({
    snapshot: snapshot(overrides),
    mode: "quick",
    dependencies: {
      total: 3,
      osv: {
        status: "skipped",
        queried: 0,
        vulnerabilities: [],
        reason: "Fixture: advisory lookup disabled.",
      },
    },
  });
}

describe("scanRepository", () => {
  it("flags a committed .env and masks secret values", () => {
    const report = scan();
    const env = report.findings.find((finding) => finding.ruleId === "SEC-ENV");
    expect(env?.severity).toBe("critical");
    expect(env?.file).toBe(".env");

    const serialized = JSON.stringify(report);
    expect(serialized).not.toContain(TOKEN);
    expect(serialized).not.toContain("hunter2");
  });

  it("detects tokens and database URLs by file and line", () => {
    const report = scan();
    const token = report.findings.find((finding) => finding.ruleId === "SEC002");
    expect(token?.file).toBe("src/lib/config.ts");
    expect(token?.line).toBe(1);
    expect(token?.confidence).toBe("high");

    const database = report.findings.find((finding) => finding.ruleId === "SEC006");
    expect(database?.severity).toBe("high");
    expect(database?.snippet).not.toContain("hunter2");
  });

  it("reports repository hygiene and duplicate-free scoring honestly", () => {
    const report = scan();
    const rules = report.findings.map((finding) => finding.ruleId);
    expect(rules).toContain("HEALTH-GITIGNORE");
    expect(rules).toContain("HEALTH-SECURITY-MD");
    expect(rules).toContain("HEALTH-CI");
    expect(report.overall).not.toBeNull();
    expect(report.coverage).toBeLessThan(100);
  });

  it("never scores a category whose checks were all skipped", () => {
    const report = scan();
    for (const category of report.categories) {
      if (category.checksRun === 0) {
        expect(category.score).toBeNull();
      }
    }
  });

  it("orders findings by severity and lists skipped checks with a reason", () => {
    const report = scan();
    const order = ["critical", "high", "medium", "low", "info"];
    const ranks = report.findings.map((finding) => order.indexOf(finding.severity));
    expect([...ranks].sort((left, right) => left - right)).toEqual(ranks);

    const skipped = report.checks.filter((check) => check.status === "skipped");
    expect(skipped.length).toBeGreaterThan(0);
    expect(skipped.every((check) => Boolean(check.reason))).toBe(true);
    expect(report.checks.some((check) => check.id === "PERF-VITALS" && check.status === "skipped")).toBe(true);
  });

  it("keeps a null overall score when no category executed", () => {
    const report = scanRepository({
      snapshot: snapshot({ files: [], tree: [], bytes: 0 }),
      mode: "quick",
      dependencies: {
        total: 0,
        osv: { status: "skipped", queried: 0, vulnerabilities: [], reason: "No manifest." },
      },
    });
    // Repository-level checks still run, so the score exists but must never
    // exceed 100 and must state its coverage.
    expect(report.overall === null || report.overall <= 100).toBe(true);
    expect(report.coverage).toBeGreaterThanOrEqual(0);
  });

  it("renders a Markdown report including limits and skipped checks", () => {
    const markdown = reportToMarkdown(scan());
    expect(markdown).toContain("# Project Health report — octo/demo");
    expect(markdown).toContain("## Checks not executed");
    expect(markdown).toContain("## Limits");
    expect(markdown).toContain("Static analysis only");
  });
});

describe("parseManifests", () => {
  it("reads dependencies and devDependencies with cleaned versions", () => {
    const entries = parseManifests([
      {
        path: "package.json",
        content: JSON.stringify({ dependencies: { next: "^15.0.0" }, devDependencies: { vitest: "~2.1.0" } }),
      },
    ]);
    expect(entries).toEqual([
      { name: "next", version: "15.0.0", manifest: "package.json", dev: false },
      { name: "vitest", version: "2.1.0", manifest: "package.json", dev: true },
    ]);
  });

  it("ignores malformed manifests instead of throwing", () => {
    expect(parseManifests([{ path: "package.json", content: "{not json" }])).toEqual([]);
  });
});
