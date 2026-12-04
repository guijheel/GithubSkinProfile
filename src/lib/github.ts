import { db } from "@/lib/db";
import { decryptToken, encryptToken } from "@/lib/crypto";
import { oauthCallbackUrl, env } from "@/lib/env";

export type GithubProfile = {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string;
  bio: string | null;
  location: string | null;
  blog: string | null;
  company: string | null;
  twitter_username: string | null;
  followers: number;
  following: number;
  public_repos: number;
  created_at: string;
};

const GITHUB_API = "https://api.github.com";
const USER_AGENT = "github-skin-studio";

async function githubFetch<T>(
  path: string,
  token: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${GITHUB_API}${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": USER_AGENT,
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    const error = new GithubApiError(mapGithubError(response.status, body), response.status);
    throw error;
  }
  return (await response.json()) as T;
}

export class GithubApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "GithubApiError";
    this.status = status;
  }
}

function mapGithubError(status: number, body: string) {
  if (status === 401) return "GitHub rejected the access token. Please reconnect your account.";
  if (status === 403) {
    return "GitHub denied the request. The token may be missing the `public_repo` scope, or you have hit a rate limit.";
  }
  if (status === 404) return "The GitHub repository or file could not be found.";
  if (status === 409) return "The README changed on GitHub since you opened this page. Refresh and try again.";
  if (status === 422) return "GitHub rejected the payload (validation failed).";
  if (status >= 500) return "GitHub is temporarily unavailable. Please retry in a moment.";
  return body || `GitHub request failed with status ${status}.`;
}

export async function fetchGithubProfile(token: string): Promise<GithubProfile> {
  return githubFetch<GithubProfile>("/user", token);
}

/** Authenticated GitHub REST call, reused by the profile audit. */
export async function githubRequest<T>(
  path: string,
  token: string,
  init: RequestInit = {},
): Promise<T> {
  return githubFetch<T>(path, token, init);
}

/** Updates the authenticated user's public profile fields. Requires the `user` scope. */
export async function updateGithubProfile(
  token: string,
  patch: { name?: string; bio?: string; location?: string; blog?: string; company?: string },
) {
  return githubFetch<GithubProfile>("/user", token, {
    method: "PATCH",
    body: JSON.stringify(patch),
    headers: { "Content-Type": "application/json" },
  });
}

export async function fetchPrimaryEmail(token: string): Promise<string | null> {
  try {
    const emails = await githubFetch<Array<{ email: string; primary: boolean; verified: boolean }>>(
      "/user/emails",
      token,
    );
    const primary = emails.find((entry) => entry.primary && entry.verified);
    return primary?.email ?? emails[0]?.email ?? null;
  } catch {
    return null;
  }
}

/** Loads and decrypts the stored GitHub token for a user. */
export async function getGithubToken(userId: string): Promise<string | null> {
  const connection = await db.gitHubConnection.findUnique({ where: { userId } });
  if (!connection) return null;
  try {
    return decryptToken(connection.encryptedAccessToken);
  } catch {
    return null;
  }
}

export async function saveGithubConnection(params: {
  userId: string;
  login: string;
  token: string;
  scopes: string[];
}) {
  const encrypted = encryptToken(params.token);
  return db.gitHubConnection.upsert({
    where: { userId: params.userId },
    create: {
      userId: params.userId,
      encryptedAccessToken: encrypted,
      scopes: params.scopes.join(" "),
      githubLogin: params.login,
    },
    update: {
      encryptedAccessToken: encrypted,
      scopes: params.scopes.join(" "),
      githubLogin: params.login,
      connectedAt: new Date(),
    },
  });
}

export type RemoteReadme = {
  exists: boolean;
  content: string;
  sha: string | null;
  branch: string;
  repoExists: boolean;
  repoPrivate: boolean;
  repoUrl: string;
};

/** Inspects the special `<username>/<username>` profile repository and its README. */
export async function inspectProfileRepository(
  username: string,
  token: string,
): Promise<RemoteReadme> {
  let repoExists = false;
  let repoPrivate = false;
  let branch = "main";
  let repoUrl = `https://github.com/${username}/${username}`;

  try {
    const repo = await githubFetch<{
      default_branch: string;
      private: boolean;
      html_url: string;
    }>(`/repos/${username}/${username}`, token);
    repoExists = true;
    branch = repo.default_branch || "main";
    repoPrivate = repo.private;
    repoUrl = repo.html_url;
  } catch (error) {
    if (error instanceof GithubApiError && error.status === 404) {
      return { exists: false, content: "", sha: null, branch, repoExists: false, repoPrivate: false, repoUrl };
    }
    throw error;
  }

  try {
    const file = await githubFetch<{ content: string; sha: string; encoding: string }>(
      `/repos/${username}/${username}/contents/README.md?ref=${encodeURIComponent(branch)}`,
      token,
    );
    const content =
      file.encoding === "base64"
        ? Buffer.from(file.content.replace(/\n/g, ""), "base64").toString("utf8")
        : file.content;
    return { exists: true, content, sha: file.sha, branch, repoExists, repoPrivate, repoUrl };
  } catch (error) {
    if (error instanceof GithubApiError && error.status === 404) {
      return { exists: false, content: "", sha: null, branch, repoExists, repoPrivate, repoUrl };
    }
    throw error;
  }
}

export async function createProfileRepository(username: string, token: string) {
  try {
    const repo = await githubFetch<{ default_branch: string; html_url: string }>("/user/repos", token, {
      method: "POST",
      body: JSON.stringify({
        name: username,
        description: "My GitHub profile, designed with GitHub Skin Studio.",
        homepage: "https://github.com/github-skin-studio",
        private: false,
        auto_init: true,
      }),
    });
    return { branch: repo.default_branch || "main", url: repo.html_url, created: true };
  } catch (error) {
    // 422 means the repository already exists — treat it as ready to use.
    if (error instanceof GithubApiError && error.status === 422) {
      return { branch: "main", url: `https://github.com/${username}/${username}`, created: false };
    }
    throw error;
  }
}

export async function putReadme(params: {
  username: string;
  token: string;
  content: string;
  sha: string | null;
  message: string;
  branch?: string;
}) {
  const body: Record<string, unknown> = {
    message: params.message,
    content: Buffer.from(params.content, "utf8").toString("base64"),
    committer: {
      name: "GitHub Skin Studio",
      email: "bot@github-skin-studio.dev",
    },
  };
  if (params.sha) body.sha = params.sha;
  if (params.branch) body.branch = params.branch;

  const result = await githubFetch<{
    content: { sha: string; html_url: string } | null;
    commit: { sha: string; html_url: string };
  }>(
    `/repos/${params.username}/${params.username}/contents/README.md`,
    params.token,
    { method: "PUT", body: JSON.stringify(body) },
  );
  return result.commit;
}

export async function listReadmeCommits(username: string, token: string, limit = 10) {
  return githubFetch<
    Array<{ sha: string; html_url: string; commit: { message: string; author: { date: string } | null } }>
  >(`/repos/${username}/${username}/commits?path=README.md&per_page=${limit}`, token);
}

export type GithubRepoInfo = {
  default_branch: string;
  html_url: string;
  private: boolean;
  full_name: string;
};

export async function getRepository(
  owner: string,
  repo: string,
  token: string,
): Promise<GithubRepoInfo | null> {
  try {
    const data = await githubFetch<GithubRepoInfo>(`/repos/${owner}/${repo}`, token);
    return data;
  } catch (error) {
    if (error instanceof GithubApiError && error.status === 404) return null;
    throw error;
  }
}

export async function createUserRepository(
  token: string,
  params: { name: string; description: string },
) {
  try {
    return await githubFetch<GithubRepoInfo>("/user/repos", token, {
      method: "POST",
      body: JSON.stringify({
        name: params.name,
        description: params.description,
        private: false,
        auto_init: true,
      }),
    });
  } catch (error) {
    if (error instanceof GithubApiError && error.status === 422) {
      return null;
    }
    throw error;
  }
}

export async function getFileSha(params: {
  owner: string;
  repo: string;
  path: string;
  token: string;
  branch?: string;
}): Promise<string | null> {
  try {
    const file = await githubFetch<{ sha: string }>(
      `/repos/${params.owner}/${params.repo}/contents/${params.path}${
        params.branch ? `?ref=${encodeURIComponent(params.branch)}` : ""
      }`,
      params.token,
    );
    return file.sha;
  } catch (error) {
    if (error instanceof GithubApiError && error.status === 404) return null;
    throw error;
  }
}

export async function putFile(params: {
  owner: string;
  repo: string;
  path: string;
  token: string;
  content: string;
  message: string;
  sha?: string | null;
  branch?: string;
}) {
  const body: Record<string, unknown> = {
    message: params.message,
    content: Buffer.from(params.content, "utf8").toString("base64"),
    committer: { name: "GitHub Skin Studio", email: "bot@github-skin-studio.dev" },
  };
  if (params.sha) body.sha = params.sha;
  if (params.branch) body.branch = params.branch;

  return githubFetch<{
    commit: { sha: string; html_url: string };
  }>(`/repos/${params.owner}/${params.repo}/contents/${params.path}`, params.token, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function githubOauthUrl(state: string, challenge: string) {
  const params = new URLSearchParams({
    client_id: env.githubClientId,
    redirect_uri: oauthCallbackUrl(),
    scope: env.githubScopes.join(" "),
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    allow_signup: "true",
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export async function exchangeGithubCode(code: string, verifier: string) {
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "User-Agent": USER_AGENT,
    },
    body: JSON.stringify({
      client_id: env.githubClientId,
      client_secret: env.githubClientSecret,
      code,
      redirect_uri: oauthCallbackUrl(),
      code_verifier: verifier,
    }),
    cache: "no-store",
  });

  const data = (await response.json()) as {
    access_token?: string;
    scope?: string;
    token_type?: string;
    error?: string;
    error_description?: string;
  };

  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description ?? data.error ?? "GitHub token exchange failed.");
  }

  return {
    token: data.access_token,
    scopes: (data.scope ?? "").split(/[,\s]+/).filter(Boolean),
  };
}
