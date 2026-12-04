import { githubRequest } from "@/lib/github";

/**
 * Bounded repository collection for the Project Health scanner.
 *
 * Only the GitHub REST API is used. Nothing from the repository is executed:
 * files are read as text and inspected statically.
 */

export type HealthFile = {
  path: string;
  content: string;
  size: number;
};

export type RepoTreeEntry = {
  path: string;
  type: "blob" | "tree";
  size?: number;
  sha: string;
};

export type RepoSnapshot = {
  owner: string;
  name: string;
  url: string;
  private: boolean;
  defaultBranch: string;
  commitSha: string;
  files: HealthFile[];
  tree: RepoTreeEntry[];
  truncatedTree: boolean;
  truncatedFiles: boolean;
  bytes: number;
};

export type ScanMode = "quick" | "full";

const SKIP_DIRECTORIES = [
  "node_modules/",
  ".git/",
  ".next/",
  "dist/",
  "build/",
  "coverage/",
  ".turbo/",
  "vendor/",
  "out/",
];

const TEXT_EXTENSIONS = [
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".yml",
  ".yaml",
  ".md",
  ".css",
  ".scss",
  ".html",
  ".py",
  ".php",
  ".go",
  ".rb",
  ".rs",
  ".java",
  ".toml",
  ".ini",
  ".conf",
  ".sh",
];

const CONFIG_PATHS = [
  "package.json",
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lockb",
  "tsconfig.json",
  "next.config.js",
  "next.config.ts",
  "next.config.mjs",
  "vite.config.ts",
  "vite.config.js",
  "tailwind.config.ts",
  "tailwind.config.js",
  "postcss.config.js",
  "postcss.config.mjs",
  "eslint.config.js",
  "eslint.config.mjs",
  ".eslintrc",
  ".eslintrc.json",
  ".gitignore",
  ".npmrc",
  ".nvmrc",
  "Dockerfile",
  "docker-compose.yml",
  "docker-compose.yaml",
  "requirements.txt",
  "pyproject.toml",
  "composer.json",
  "go.mod",
  "Cargo.toml",
  "README.md",
  "LICENSE",
  "SECURITY.md",
  "CONTRIBUTING.md",
  "CHANGELOG.md",
  ".github/dependabot.yml",
  ".github/dependabot.yaml",
  "src/app/layout.tsx",
  "src/app/page.tsx",
  "app/layout.tsx",
  "app/page.tsx",
  "src/app/sitemap.ts",
  "src/app/robots.ts",
  "app/sitemap.ts",
  "app/robots.ts",
  "public/manifest.json",
  "firebase.ts",
  "firebaseConfig.js",
  "src/firebase.ts",
  "src/firebaseConfig.js",
];

const LIMITS: Record<ScanMode, { files: number; bytes: number }> = {
  quick: { files: 90, bytes: 600_000 },
  full: { files: 320, bytes: 2_000_000 },
};

function isSkipped(path: string) {
  return SKIP_DIRECTORIES.some((directory) => path.startsWith(directory) || path.includes(`/${directory}`));
}

function isText(path: string) {
  const lower = path.toLowerCase();
  if (lower.endsWith("dockerfile")) return true;
  if (CONFIG_PATHS.includes(path)) return true;
  if (/^\.env(\.|$)/.test(lower)) return true;
  return TEXT_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

function isConfig(path: string) {
  return (
    CONFIG_PATHS.includes(path) ||
    /^\.github\/workflows\/.+\.ya?ml$/.test(path) ||
    /^\.env(\.|$)/.test(path)
  );
}

export async function fetchRepoSnapshot(params: {
  owner: string;
  repo: string;
  token: string;
  mode: ScanMode;
}): Promise<RepoSnapshot> {
  const { owner, repo, token, mode } = params;
  const meta = await githubRequest<{
    name: string;
    full_name: string;
    html_url: string;
    private: boolean;
    default_branch: string;
  }>(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, token);

  const commits = await githubRequest<Array<{ sha: string }>>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits?per_page=1&sha=${encodeURIComponent(meta.default_branch)}`,
    token,
  );
  const commitSha = commits[0]?.sha ?? meta.default_branch;

  const treeResponse = await githubRequest<{
    tree: RepoTreeEntry[];
    truncated: boolean;
  }>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(commitSha)}?recursive=1`,
    token,
  );

  const allFiles = treeResponse.tree.filter((entry) => entry.type === "blob" && !isSkipped(entry.path));
  const limit = LIMITS[mode];

  const configFiles = allFiles.filter((entry) => isConfig(entry.path));
  const sourceFiles = allFiles
    .filter((entry) => !isConfig(entry.path) && isText(entry.path) && (entry.size ?? 0) < 400_000)
    .sort((left, right) => (right.size ?? 0) - (left.size ?? 0));

  const selected: RepoTreeEntry[] = [];
  let plannedBytes = 0;
  let truncatedFiles = false;

  for (const entry of [...configFiles, ...sourceFiles]) {
    if (selected.length >= limit.files) {
      truncatedFiles = true;
      break;
    }
    const size = entry.size ?? 0;
    if (plannedBytes + size > limit.bytes) {
      truncatedFiles = true;
      continue;
    }
    selected.push(entry);
    plannedBytes += size;
  }

  const files: HealthFile[] = [];
  let bytes = 0;
  const concurrency = 6;

  for (let index = 0; index < selected.length; index += concurrency) {
    const batch = selected.slice(index, index + concurrency);
    const results = await Promise.all(
      batch.map(async (entry) => {
        try {
          const file = await githubRequest<{ content: string; encoding: string; size: number }>(
            `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${entry.path
              .split("/")
              .map(encodeURIComponent)
              .join("/")}?ref=${encodeURIComponent(commitSha)}`,
            token,
          );
          if (file.encoding !== "base64") return null;
          const content = Buffer.from(file.content.replace(/\n/g, ""), "base64").toString("utf8");
          return { path: entry.path, content, size: file.size ?? content.length };
        } catch {
          // A single unreadable file must not abort the whole scan.
          return null;
        }
      }),
    );
    for (const file of results) {
      if (!file) continue;
      files.push(file);
      bytes += file.size;
    }
  }

  return {
    owner,
    name: meta.name,
    url: meta.html_url,
    private: meta.private,
    defaultBranch: meta.default_branch,
    commitSha,
    files,
    tree: allFiles,
    truncatedTree: treeResponse.truncated,
    truncatedFiles,
    bytes,
  };
}
