import { githubRequest, putFile } from "@/lib/github";
import type { RepoSnapshot } from "@/lib/health/fetch";
import type { HealthReport } from "@/lib/health/scan";

/**
 * Safe, additive fixes only.
 *
 * The engine never rewrites source code, never deletes a file, never changes a
 * permission and never touches the default branch: fixes are committed on a new
 * branch and proposed through a pull request.
 */

export type FixProposal = {
  id: string;
  path: string;
  title: string;
  description: string;
  risk: "low";
  mode: "create" | "append";
  content: string;
  findingRuleIds: string[];
};

export type AppliedFix = {
  path: string;
  status: "committed" | "skipped" | "failed";
  reason?: string;
};

export type ApplyFixesResult = {
  branch: string;
  pullRequestUrl: string | null;
  commitSha: string | null;
  applied: AppliedFix[];
  skipped: AppliedFix[];
};

function packageManager(snapshot: RepoSnapshot) {
  if (snapshot.tree.some((entry) => entry.path === "pnpm-lock.yaml")) return "pnpm";
  if (snapshot.tree.some((entry) => entry.path === "yarn.lock")) return "yarn";
  if (snapshot.tree.some((entry) => entry.path === "bun.lockb")) return "bun";
  return "npm";
}

function ciWorkflow(manager: string) {
  const install =
    manager === "pnpm"
      ? "pnpm install --frozen-lockfile"
      : manager === "yarn"
        ? "yarn install --immutable"
        : manager === "bun"
          ? "bun install --frozen-lockfile"
          : "npm ci";
  const run = (script: string) =>
    manager === "pnpm" ? `pnpm run ${script}` : manager === "yarn" ? `yarn ${script}` : manager === "bun" ? `bun run ${script}` : `npm run ${script}`;

  return `name: CI

on:
  push:
    branches: [main, master]
  pull_request:

permissions:
  contents: read

jobs:
  checks:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: ${manager === "npm" ? "npm" : manager}

      - name: Install
        run: ${install}

      - name: Lint
        run: ${run("lint")}
        continue-on-error: true

      - name: Type check
        run: ${run("typecheck")}
        continue-on-error: true

      - name: Test
        run: ${run("test")}
        continue-on-error: true

      - name: Build
        run: ${run("build")}

      - name: Dependency review
        uses: actions/dependency-review-action@v4
        if: github.event_name == 'pull_request'
        continue-on-error: true
`;
}

const SECURITY_MD = `# Security policy

## Reporting a vulnerability

Please do not open a public issue for a security problem.

1. Use **Security → Advisories → Report a vulnerability** on this repository
   (private advisory), or contact the maintainers privately.
2. Include the affected version, a description and reproduction steps.
3. You can expect an initial response within 7 days.

## Supported versions

Security fixes are applied to the latest release on the default branch.

## Scope

This policy covers the code in this repository. Third-party dependencies are
reported upstream, but we will bump them promptly when an advisory is published.
`;

const CONTRIBUTING_MD = `# Contributing

## Setup

1. Clone the repository and install dependencies with the lockfile.
2. Copy \`.env.example\` to \`.env\` if the project documents environment variables.
3. Run the development command described in the README.

## Before opening a pull request

- Keep the change focused; avoid unrelated reformatting.
- Run the available checks (lint, type check, tests, build).
- Add a test when behaviour changes.
- Describe the problem and the chosen solution in the pull request.

## Commit messages

Use the imperative mood and explain *why* the change was made.
`;

const GITIGNORE = `# Dependencies
node_modules/
.pnp/
.pnp.js

# Build output
.next/
out/
dist/
build/
coverage/
.turbo/
*.tsbuildinfo

# Environment
.env
.env.local
.env.*.local
.env.production.local
.env.development.local

# Logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*

# Editor and OS
.DS_Store
Thumbs.db
.idea/
.vscode/*
!.vscode/extensions.json

# Misc
*.pem
.cache/
`;

const DEPENDABOT = `version: 2
updates:
  - package-ecosystem: npm
    directory: "/"
    schedule:
      interval: weekly
    open-pull-requests-limit: 5
    groups:
      minor-and-patch:
        update-types: [minor, patch]

  - package-ecosystem: github-actions
    directory: "/"
    schedule:
      interval: weekly
`;

export function buildFixProposals(snapshot: RepoSnapshot, report: HealthReport): FixProposal[] {
  const paths = new Set(snapshot.tree.map((entry) => entry.path));
  const proposals: FixProposal[] = [];
  const manager = packageManager(snapshot);

  if (!paths.has(".gitignore")) {
    proposals.push({
      id: "gitignore",
      path: ".gitignore",
      title: "Create a .gitignore",
      description: "Ignore dependencies, build output, logs and environment files.",
      risk: "low",
      mode: "create",
      content: GITIGNORE,
      findingRuleIds: ["HEALTH-GITIGNORE"],
    });
  } else {
    const existing = snapshot.files.find((file) => file.path === ".gitignore");
    if (existing && !/(^|\n)\s*\.env/.test(existing.content)) {
      proposals.push({
        id: "gitignore-env",
        path: ".gitignore",
        title: "Ignore .env files",
        description: "Append environment file patterns to the existing .gitignore.",
        risk: "low",
        mode: "append",
        content: `${existing.content.trimEnd()}\n\n# Environment\n.env\n.env.local\n.env.*.local\n`,
        findingRuleIds: ["HEALTH-GITIGNORE-ENV"],
      });
    }
  }

  if (!paths.has("SECURITY.md")) {
    proposals.push({
      id: "security-md",
      path: "SECURITY.md",
      title: "Add a security policy",
      description: "Document how to report a vulnerability privately.",
      risk: "low",
      mode: "create",
      content: SECURITY_MD,
      findingRuleIds: ["HEALTH-SECURITY-MD"],
    });
  }

  if (!paths.has("CONTRIBUTING.md")) {
    proposals.push({
      id: "contributing-md",
      path: "CONTRIBUTING.md",
      title: "Add a contribution guide",
      description: "Document setup, checks and pull request expectations.",
      risk: "low",
      mode: "create",
      content: CONTRIBUTING_MD,
      findingRuleIds: ["HEALTH-CONTRIBUTING"],
    });
  }

  const hasWorkflow = snapshot.tree.some((entry) => /^\.github\/workflows\/.+\.ya?ml$/.test(entry.path));
  if (!hasWorkflow) {
    proposals.push({
      id: "ci",
      path: ".github/workflows/ci.yml",
      title: "Add a CI workflow",
      description: `Run install, lint, type check, tests and build with ${manager}.`,
      risk: "low",
      mode: "create",
      content: ciWorkflow(manager),
      findingRuleIds: ["HEALTH-CI"],
    });
  }

  if (!paths.has(".github/dependabot.yml") && !paths.has(".github/dependabot.yaml")) {
    proposals.push({
      id: "dependabot",
      path: ".github/dependabot.yml",
      title: "Configure Dependabot",
      description: "Weekly grouped updates for npm and GitHub Actions.",
      risk: "low",
      mode: "create",
      content: DEPENDABOT,
      findingRuleIds: ["HEALTH-DEPENDABOT"],
    });
  }

  const reportedRules = new Set(report.findings.map((finding) => finding.ruleId));
  return proposals.filter((proposal) => proposal.findingRuleIds.some((rule) => reportedRules.has(rule)) || proposal.id === "gitignore");
}

export async function applyFixProposals(params: {
  token: string;
  snapshot: RepoSnapshot;
  proposals: FixProposal[];
  fixIds: string[];
}): Promise<ApplyFixesResult> {
  const selected = params.proposals.filter((proposal) => params.fixIds.includes(proposal.id));
  const branch = `skin-studio/health-${Date.now().toString(36)}`;
  const base = params.snapshot.defaultBranch;
  const owner = params.snapshot.owner;
  const repo = params.snapshot.name;

  await githubRequest(`/repos/${owner}/${repo}/git/refs`, params.token, {
    method: "POST",
    body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: params.snapshot.commitSha }),
  });

  const applied: AppliedFix[] = [];
  const skipped: AppliedFix[] = [];
  let lastCommit: string | null = null;

  for (const proposal of selected) {
    const exists = params.snapshot.tree.some((entry) => entry.path === proposal.path);
    if (proposal.mode === "create" && exists) {
      skipped.push({ path: proposal.path, status: "skipped", reason: "File already exists; it was not overwritten." });
      continue;
    }
    try {
      const result = await putFile({
        owner,
        repo,
        path: proposal.path,
        token: params.token,
        content: proposal.content,
        message: `chore(health): ${proposal.title.toLowerCase()}\n\nGenerated by GitHub Skin Studio after a repository audit.`,
        branch,
      });
      lastCommit = result.commit.sha;
      applied.push({ path: proposal.path, status: "committed" });
    } catch (error) {
      applied.push({
        path: proposal.path,
        status: "failed",
        reason: error instanceof Error ? error.message : "Unknown GitHub error",
      });
    }
  }

  if (applied.filter((entry) => entry.status === "committed").length === 0) {
    skipped.push({
      path: branch,
      status: "skipped",
      reason: "No file was committed, so no pull request was opened.",
    });
    return { branch, pullRequestUrl: null, commitSha: lastCommit, applied, skipped };
  }

  try {
    const pull = await githubRequest<{ html_url: string }>(`/repos/${owner}/${repo}/pulls`, params.token, {
      method: "POST",
      body: JSON.stringify({
        title: "chore(health): repository hygiene files",
        head: branch,
        base,
        body: [
          "This pull request was generated by the GitHub Skin Studio Project Health module.",
          "",
          "It only adds repository hygiene files. No source file was modified, no dependency was changed and no permission was altered.",
          "",
          ...applied.filter((entry) => entry.status === "committed").map((entry) => `- \`${entry.path}\``),
          "",
          "Review it, then merge or close it. Closing the pull request leaves the default branch untouched.",
        ].join("\n"),
      }),
    });
    return { branch, pullRequestUrl: pull.html_url, commitSha: lastCommit, applied, skipped };
  } catch (error) {
    return {
      branch,
      pullRequestUrl: null,
      commitSha: lastCommit,
      applied,
      skipped: [
        ...skipped,
        {
          path: branch,
          status: "failed",
          reason: `Files were committed to the branch but the pull request failed: ${
            error instanceof Error ? error.message : "unknown error"
          }`,
        },
      ],
    };
  }
}
