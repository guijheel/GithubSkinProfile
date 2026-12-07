import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/auth/github/callback/route";

const mocks = vi.hoisted(() => ({
  exchangeGithubCode: vi.fn(),
  fetchGithubProfile: vi.fn(),
  fetchPrimaryEmail: vi.fn(),
  saveGithubConnection: vi.fn(),
  upsert: vi.fn(),
  createSession: vi.fn(),
}));

vi.mock("@/lib/github", () => ({
  exchangeGithubCode: mocks.exchangeGithubCode,
  fetchGithubProfile: mocks.fetchGithubProfile,
  fetchPrimaryEmail: mocks.fetchPrimaryEmail,
  saveGithubConnection: mocks.saveGithubConnection,
}));
vi.mock("@/lib/db", () => ({ db: { user: { upsert: mocks.upsert } } }));
vi.mock("@/lib/session", () => ({ createSession: mocks.createSession }));

function callback(query: string, cookies = "") {
  return new NextRequest(`http://localhost:3000/api/auth/github/callback?${query}`, {
    headers: cookies ? { cookie: cookies } : undefined,
  });
}

const profile = {
  id: 42,
  login: "alice",
  name: "Alice",
  email: "alice@example.com",
  avatar_url: "https://avatars.githubusercontent.com/u/42",
  bio: null,
  location: null,
  blog: null,
  company: null,
  twitter_username: null,
  followers: 1,
  following: 2,
  public_repos: 3,
  created_at: "2020-01-01T00:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/auth/github/callback", () => {
  it("rejects a callback without code or state", async () => {
    const response = await GET(callback(""));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/login?error=missing_code");
    expect(mocks.exchangeGithubCode).not.toHaveBeenCalled();
  });

  it("rejects a state that does not match the cookie", async () => {
    const response = await GET(callback("code=abc&state=forged", "gss_oauth_state=real; gss_oauth_verifier=v"));
    expect(response.headers.get("location")).toContain("/login?error=invalid_state");
    expect(mocks.exchangeGithubCode).not.toHaveBeenCalled();
  });

  it("rejects a state when the state cookie is missing", async () => {
    const response = await GET(callback("code=abc&state=any"));
    expect(response.headers.get("location")).toContain("/login?error=invalid_state");
  });

  it("reports a denied authorization", async () => {
    const response = await GET(callback("error=access_denied"));
    expect(response.headers.get("location")).toContain("/login?error=access_denied");
  });

  it("creates a session and honours the safe next path", async () => {
    mocks.exchangeGithubCode.mockResolvedValue({ token: "gh-token", scopes: ["public_repo"] });
    mocks.fetchGithubProfile.mockResolvedValue(profile);
    mocks.upsert.mockResolvedValue({ id: "user-1" });
    mocks.saveGithubConnection.mockResolvedValue({});
    mocks.createSession.mockResolvedValue("session-token");

    const response = await GET(
      callback(
        "code=abc&state=state-1",
        "gss_oauth_state=state-1; gss_oauth_verifier=verifier-1; gss_oauth_next=/dashboard/skins",
      ),
    );

    expect(mocks.saveGithubConnection).toHaveBeenCalledWith({
      userId: "user-1",
      login: "alice",
      token: "gh-token",
      scopes: ["public_repo"],
    });
    expect(mocks.createSession).toHaveBeenCalledWith("user-1");
    expect(response.headers.get("location")).toContain("/dashboard/skins");
  });

  it("ignores an unsafe next path", async () => {
    mocks.exchangeGithubCode.mockResolvedValue({ token: "gh-token", scopes: [] });
    mocks.fetchGithubProfile.mockResolvedValue(profile);
    mocks.upsert.mockResolvedValue({ id: "user-1" });
    mocks.saveGithubConnection.mockResolvedValue({});
    mocks.createSession.mockResolvedValue("session-token");

    const response = await GET(
      callback(
        "code=abc&state=state-1",
        "gss_oauth_state=state-1; gss_oauth_verifier=verifier-1; gss_oauth_next=https://evil.example",
      ),
    );

    expect(response.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("redirects to the failure page when GitHub rejects the code", async () => {
    mocks.exchangeGithubCode.mockRejectedValue(new Error("bad code"));
    const response = await GET(
      callback("code=abc&state=state-1", "gss_oauth_state=state-1; gss_oauth_verifier=verifier-1"),
    );
    expect(response.headers.get("location")).toContain("/login?error=oauth_failed");
  });
});
