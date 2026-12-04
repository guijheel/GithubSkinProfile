import {
  GithubApiError,
  fetchGithubProfile,
  githubRequest,
  inspectProfileRepository,
} from "@/lib/github";
import {
  analyzeProfile,
  rankProjects,
  type AuditInput,
  type AuditProfile,
  type AuditRepo,
} from "@/lib/audit/analyze";

/**
 * Collects the public data used by the audit. Nothing is inferred: if a call
 * fails, the field stays unknown instead of being filled with a placeholder.
 */

type RawRepo = {
  name: string;
  description: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  created_at: string;
  updated_at: string;
  archived: boolean;
  license: { spdx_id: string | null } | null;
  default_branch: string;
  html_url: string;
  homepage: string | null;
};

const ENRICH_LIMIT = 8;

async function safe<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof GithubApiError && error.status === 404) return null;
    // Rate limits and permissions must not break the whole audit.
    if (error instanceof GithubApiError && (error.status === 403 || error.status === 429)) return null;
    throw error;
  }
}

export async function collectAuditInput(token: string): Promise<AuditInput> {
  const user = await fetchGithubProfile(token);
  const rawRepos = await githubRequest<RawRepo[]>(
    `/users/${encodeURIComponent(user.login)}/repos?per_page=100&sort=updated&type=owner`,
    token,
  );

  const repos: AuditRepo[] = rawRepos.map((repo) => ({
    name: repo.name,
    description: repo.description,
    language: repo.language,
    topics: repo.topics ?? [],
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    createdAt: repo.created_at,
    updatedAt: repo.updated_at,
    archived: repo.archived,
    license: repo.license?.spdx_id ?? null,
    defaultBranch: repo.default_branch,
    url: repo.html_url,
    homepage: repo.homepage,
    hasReadme: null,
    releases: null,
  }));

  // Only the most promising repositories are enriched, to respect rate limits.
  const candidates = rankProjects(repos).slice(0, ENRICH_LIMIT);
  await Promise.all(
    candidates.map(async (candidate) => {
      const repo = repos.find((entry) => entry.name === candidate.name);
      if (!repo) return;
      const [readme, releases] = await Promise.all([
        safe(
          githubRequest<{ name: string }>(
            `/repos/${encodeURIComponent(user.login)}/${encodeURIComponent(repo.name)}/readme`,
            token,
          ),
        ),
        safe(
          githubRequest<unknown[]>(
            `/repos/${encodeURIComponent(user.login)}/${encodeURIComponent(repo.name)}/releases?per_page=1`,
            token,
          ),
        ),
      ]);
      repo.hasReadme = readme !== null;
      repo.releases = Array.isArray(releases) ? releases.length : 0;
    }),
  );

  const readme = await inspectProfileRepository(user.login, token);

  const profile: AuditProfile = {
    login: user.login,
    name: user.name,
    bio: user.bio,
    location: user.location,
    company: user.company,
    blog: user.blog,
    twitter: user.twitter_username,
    email: user.email,
    followers: user.followers,
    following: user.following,
    publicRepos: user.public_repos,
    createdAt: user.created_at,
    avatarUrl: user.avatar_url,
  };

  return { profile, repos, readme };
}

export async function runAudit(
  token: string,
  options: { positioning?: string } = {},
) {
  const input = await collectAuditInput(token);
  return analyzeProfile({ ...input, positioning: options.positioning });
}
