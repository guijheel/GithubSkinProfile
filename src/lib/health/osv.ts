/**
 * Dependency vulnerability lookup through the OSV.dev API.
 *
 * This is a remote read-only query: no dependency is installed and no script
 * from the scanned repository is ever executed.
 */

export type DependencyEntry = {
  name: string;
  version: string;
  manifest: string;
  dev: boolean;
};

export type DependencyVulnerability = {
  id: string;
  package: string;
  version: string;
  summary: string;
  severity: "critical" | "high" | "medium" | "low";
  url: string;
  aliases: string[];
};

export type OsvResult = {
  status: "queried" | "skipped" | "failed";
  reason?: string;
  queried: number;
  vulnerabilities: DependencyVulnerability[];
};

const MAX_QUERIES = 80;
const OSV_ENDPOINT = "https://api.osv.dev/v1/querybatch";

function cleanVersion(raw: string) {
  return raw.replace(/^[\^~>=<\s]+/, "").split(" ")[0] ?? raw;
}

export function parseManifests(files: Array<{ path: string; content: string }>): DependencyEntry[] {
  const entries: DependencyEntry[] = [];
  const seen = new Set<string>();

  for (const file of files) {
    if (!/(^|\/)package\.json$/.test(file.path)) continue;
    try {
      const parsed = JSON.parse(file.content) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      for (const [field, dev] of [
        ["dependencies", false],
        ["devDependencies", true],
      ] as const) {
        const source = field === "dependencies" ? parsed.dependencies : parsed.devDependencies;
        for (const [name, version] of Object.entries(source ?? {})) {
          const key = `${name}@${version}`;
          if (seen.has(key)) continue;
          seen.add(key);
          entries.push({ name, version: cleanVersion(version), manifest: file.path, dev });
        }
      }
    } catch {
      // Invalid package.json is reported by the scanner, not here.
    }
  }

  return entries;
}

function severityOf(vulnerability: {
  database_specific?: { severity?: string };
  severity?: Array<{ type: string; score: string }>;
}): "critical" | "high" | "medium" | "low" {
  const raw = vulnerability.database_specific?.severity?.toLowerCase();
  if (raw === "critical" || raw === "high" || raw === "medium" || raw === "low") return raw;

  const cvss = vulnerability.severity?.find((entry) => entry.type === "CVSS_V3");
  if (cvss?.score) {
    const vector = cvss.score;
    const score = Number(/(\d+\.\d+)$/.exec(vector)?.[1] ?? 0);
    if (score >= 9) return "critical";
    if (score >= 7) return "high";
    if (score >= 4) return "medium";
    return "low";
  }
  return "medium";
}

export async function queryOsv(dependencies: DependencyEntry[]): Promise<OsvResult> {
  if (dependencies.length === 0) {
    return {
      status: "skipped",
      reason: "No npm dependency manifest was found.",
      queried: 0,
      vulnerabilities: [],
    };
  }

  const queried = dependencies.slice(0, MAX_QUERIES);
  try {
    const response = await fetch(OSV_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        queries: queried.map((dependency) => ({
          package: { name: dependency.name, ecosystem: "npm" },
          version: dependency.version,
        })),
      }),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        status: "failed",
        reason: `OSV returned ${response.status}; dependency vulnerabilities were not verified.`,
        queried: queried.length,
        vulnerabilities: [],
      };
    }

    const body = (await response.json()) as {
      results?: Array<{
        vulns?: Array<{
          id: string;
          summary?: string;
          aliases?: string[];
          database_specific?: { severity?: string };
          severity?: Array<{ type: string; score: string }>;
        }>;
      }>;
    };

    const vulnerabilities: DependencyVulnerability[] = [];
    body.results?.forEach((result, index) => {
      const dependency = queried[index];
      if (!dependency) return;
      for (const vulnerability of result.vulns ?? []) {
        vulnerabilities.push({
          id: vulnerability.id,
          package: dependency.name,
          version: dependency.version,
          summary: vulnerability.summary ?? "No summary provided by OSV.",
          severity: severityOf(vulnerability),
          url: `https://osv.dev/vulnerability/${vulnerability.id}`,
          aliases: vulnerability.aliases ?? [],
        });
      }
    });

    return {
      status: "queried",
      queried: queried.length,
      vulnerabilities,
      reason:
        dependencies.length > MAX_QUERIES
          ? `Only the first ${MAX_QUERIES} of ${dependencies.length} dependencies were queried.`
          : undefined,
    };
  } catch (error) {
    return {
      status: "failed",
      reason: `OSV could not be reached (${error instanceof Error ? error.message : "unknown error"}); dependency vulnerabilities were not verified.`,
      queried: queried.length,
      vulnerabilities: [],
    };
  }
}
