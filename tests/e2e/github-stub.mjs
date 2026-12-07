#!/usr/bin/env node
/**
 * Minimal GitHub REST stub for the Playwright suite.
 *
 * The application only talks to this server when `E2E_STUB=1` and
 * `GITHUB_API_BASE_URL` point here (see `src/lib/env.ts`), so no test-only
 * branch exists in the calling code. Only the endpoints exercised by the E2E
 * flows are implemented; anything else returns 404.
 */

import { createHash } from "node:crypto";
import http from "node:http";

const PORT = Number(process.env.GITHUB_STUB_PORT ?? 4010);
const TOKEN = process.env.GITHUB_STUB_TOKEN ?? "e2e-token";
const BRANCH = "main";

const LOGIN = "e2e-alice";

function sha(content) {
  return createHash("sha1").update(content).digest("hex");
}

function initialState() {
  const readme = "# Old profile\n\nThis README exists before the test publishes.\n";
  return { readme, sha: sha(readme), commits: [], repoExists: true };
}

let state = initialState();

const profile = {
  id: 989898,
  login: LOGIN,
  name: "E2E Alice",
  email: "e2e@example.com",
  avatar_url: "https://avatars.githubusercontent.com/u/989898",
  bio: "E2E profile",
  location: null,
  blog: null,
  company: null,
  twitter_username: null,
  followers: 3,
  following: 4,
  public_repos: 5,
  created_at: "2020-01-01T00:00:00Z",
};

function json(response, status, body) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(payload),
  });
  response.end(payload);
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function readmeFile() {
  return {
    name: "README.md",
    path: "README.md",
    sha: state.sha,
    size: Buffer.byteLength(state.readme),
    encoding: "base64",
    content: Buffer.from(state.readme, "utf8").toString("base64"),
    type: "file",
  };
}

function repoInfo(owner, repo) {
  return {
    id: 1,
    name: repo,
    full_name: `${owner}/${repo}`,
    private: false,
    default_branch: BRANCH,
    html_url: `https://github.com/${owner}/${repo}`,
  };
}

function commitInfo(message, content) {
  return {
    sha: sha(`${message}:${content}:${state.commits.length}`),
    html_url: `https://github.com/${LOGIN}/${LOGIN}/commit/stub`,
    commit: { message, author: { date: new Date().toISOString() } },
  };
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${PORT}`);
  const path = url.pathname;

  // Test control endpoints (no authentication).
  if (path === "/__health") return json(response, 200, { ok: true });
  if (path === "/__reset") {
    state = initialState();
    return json(response, 200, { ok: true });
  }
  if (path === "/__state") {
    return json(response, 200, {
      readme: state.readme,
      sha: state.sha,
      repoExists: state.repoExists,
      commits: state.commits.length,
    });
  }

  if (request.headers.authorization !== `Bearer ${TOKEN}`) {
    return json(response, 401, { message: "Bad credentials" });
  }

  const parts = path.split("/").filter(Boolean);

  if (path === "/user") {
    if (request.method === "PATCH") return json(response, 200, profile);
    return json(response, 200, profile);
  }
  if (path === "/user/emails") return json(response, 200, [{ email: profile.email, primary: true, verified: true }]);
  if (path === "/user/repos" && request.method === "POST") {
    const body = await readJson(request);
    state.repoExists = true;
    return json(response, 201, repoInfo(LOGIN, body.name ?? LOGIN));
  }
  if (path === "/user/repos") return json(response, 200, [repoInfo(LOGIN, LOGIN)]);
  if (path === "/rate_limit") return json(response, 200, { resources: {} });

  // /repos/:owner/:repo
  if (parts[0] === "repos" && parts.length >= 3) {
    const owner = parts[1];
    const repo = parts[2];

    if (!state.repoExists) return json(response, 404, { message: "Not Found" });

    if (parts.length === 3) return json(response, 200, repoInfo(owner, repo));

    if (parts[3] === "contents" && parts[4] === "README.md") {
      if (request.method === "PUT") {
        const body = await readJson(request);
        if (body.sha && body.sha !== state.sha) {
          return json(response, 409, { message: "sha does not match" });
        }
        state.readme = Buffer.from(body.content ?? "", "base64").toString("utf8");
        state.sha = sha(state.readme);
        const commit = commitInfo(body.message ?? "update", state.readme);
        state.commits.push(commit.sha);
        return json(response, 200, { content: readmeFile(), commit });
      }
      return json(response, 200, readmeFile());
    }

    if (parts[3] === "commits") {
      return json(
        response,
        200,
        state.commits.map((entry) => ({
          sha: entry,
          html_url: `https://github.com/${owner}/${repo}/commit/${entry}`,
          commit: { message: "stub commit", author: { date: new Date().toISOString() } },
        })),
      );
    }
  }

  return json(response, 404, { message: "Not Found" });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`GitHub stub listening on http://127.0.0.1:${PORT}`);
});
