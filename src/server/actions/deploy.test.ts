import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultSkinConfig } from "@/lib/skin/schema";
import { GithubApiError } from "@/lib/github";
import { applyDeployment } from "@/server/actions/deploy";

const mocks = vi.hoisted(() => ({
  db: {
    skin: { findFirst: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    skinVersion: {
      aggregate: vi.fn(),
      create: vi.fn(),
      findFirst: vi.fn(),
      deleteMany: vi.fn(),
    },
    deployment: { create: vi.fn() },
    user: { update: vi.fn() },
    gitHubConnection: { findUnique: vi.fn() },
    $transaction: vi.fn(),
  },
  requireUser: vi.fn(),
  getGithubToken: vi.fn(),
  inspectProfileRepository: vi.fn(),
  createProfileRepository: vi.fn(),
  putReadme: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/github", () => {
  class MockGithubApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.name = "GithubApiError";
      this.status = status;
    }
  }
  return {
    GithubApiError: MockGithubApiError,
    getGithubToken: mocks.getGithubToken,
    inspectProfileRepository: mocks.inspectProfileRepository,
    createProfileRepository: mocks.createProfileRepository,
    putReadme: mocks.putReadme,
  };
});

let sequence = 0;
function user() {
  sequence += 1;
  return { id: `user-${sequence}`, username: `alice${sequence}` };
}

const remoteReadme = {
  exists: true,
  content: "# Old profile",
  sha: "remote-sha",
  branch: "main",
  repoExists: true,
  repoPrivate: false,
  repoUrl: "https://github.com/alice/alice",
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.db.gitHubConnection.findUnique.mockResolvedValue({ scopes: "user public_repo" });
  mocks.db.skinVersion.aggregate.mockResolvedValue({ _max: { version: null } });
  mocks.db.$transaction.mockResolvedValue([]);
  mocks.getGithubToken.mockResolvedValue("gh-token");
  mocks.inspectProfileRepository.mockResolvedValue(remoteReadme);
  mocks.putReadme.mockResolvedValue({
    sha: "new-commit",
    html_url: "https://github.com/alice/alice/commit/new-commit",
  });
});

function ownSkin(owner: { id: string; username: string }) {
  return {
    id: "skin-a",
    userId: owner.id,
    name: "My skin",
    configuration: defaultSkinConfig,
  };
}

describe("applyDeployment", () => {
  it("requires an explicit `confirmed: true`", async () => {
    const owner = user();
    mocks.requireUser.mockResolvedValue(owner);

    const result = await applyDeployment({
      skinId: "skin-a",
      expectedSha: null,
      createRepo: false,
    });

    expect(result).toEqual({ ok: false, error: "The deployment request was invalid." });
    expect(mocks.putReadme).not.toHaveBeenCalled();
  });

  it("rejects `confirmed: false`", async () => {
    const owner = user();
    mocks.requireUser.mockResolvedValue(owner);

    const result = await applyDeployment({
      skinId: "skin-a",
      expectedSha: null,
      createRepo: false,
      confirmed: false,
    });

    expect(result).toEqual({ ok: false, error: "The deployment request was invalid." });
    expect(mocks.putReadme).not.toHaveBeenCalled();
  });

  it("stops after 10 attempts per minute", async () => {
    const owner = user();
    mocks.requireUser.mockResolvedValue(owner);

    for (let attempt = 0; attempt < 10; attempt += 1) {
      await applyDeployment({ skinId: "skin-a", expectedSha: null, createRepo: false });
    }
    const blocked = await applyDeployment({
      skinId: "skin-a",
      expectedSha: null,
      createRepo: false,
      confirmed: true,
    });

    expect(blocked).toEqual({
      ok: false,
      error: "Too many deployments. Wait a minute before trying again.",
    });
    expect(mocks.putReadme).not.toHaveBeenCalled();
  });

  it("refuses to write a skin owned by someone else", async () => {
    const owner = user();
    mocks.requireUser.mockResolvedValue(owner);
    mocks.db.skin.findFirst.mockResolvedValue(null);

    const result = await applyDeployment({
      skinId: "skin-of-b",
      expectedSha: null,
      createRepo: false,
      confirmed: true,
    });

    expect(result).toEqual({ ok: false, error: "Skin not found." });
    expect(mocks.db.skin.findFirst).toHaveBeenCalledWith({
      where: { id: "skin-of-b", userId: owner.id },
    });
    expect(mocks.getGithubToken).not.toHaveBeenCalled();
  });

  it("blocks a stale preview instead of overwriting the remote README", async () => {
    const owner = user();
    mocks.requireUser.mockResolvedValue(owner);
    mocks.db.skin.findFirst.mockResolvedValue(ownSkin(owner));

    const result = await applyDeployment({
      skinId: "skin-a",
      expectedSha: "sha-from-an-older-preview",
      createRepo: false,
      confirmed: true,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("changed on GitHub");
    expect(mocks.putReadme).not.toHaveBeenCalled();
  });

  it("does not create the profile repository without consent", async () => {
    const owner = user();
    mocks.requireUser.mockResolvedValue(owner);
    mocks.db.skin.findFirst.mockResolvedValue(ownSkin(owner));
    mocks.inspectProfileRepository.mockResolvedValue({
      ...remoteReadme,
      exists: false,
      repoExists: false,
      sha: null,
      content: "",
    });

    const result = await applyDeployment({
      skinId: "skin-a",
      expectedSha: null,
      createRepo: false,
      confirmed: true,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("does not exist yet");
    expect(mocks.createProfileRepository).not.toHaveBeenCalled();
    expect(mocks.putReadme).not.toHaveBeenCalled();
  });

  it("creates the repository and publishes when consent is given", async () => {
    const owner = user();
    mocks.requireUser.mockResolvedValue(owner);
    mocks.db.skin.findFirst.mockResolvedValue(ownSkin(owner));
    // The repository does not exist yet; once created, GitHub exposes its README.
    mocks.inspectProfileRepository.mockResolvedValueOnce({
      ...remoteReadme,
      exists: false,
      repoExists: false,
      sha: null,
      content: "",
    });
    mocks.createProfileRepository.mockResolvedValue({
      branch: "main",
      url: `https://github.com/${owner.username}/${owner.username}`,
      created: true,
    });
    mocks.db.skinVersion.create.mockResolvedValue({});
    mocks.db.deployment.create.mockResolvedValue({});
    mocks.db.user.update.mockResolvedValue({});

    const result = await applyDeployment({
      skinId: "skin-a",
      expectedSha: null,
      createRepo: true,
      confirmed: true,
    });

    expect(mocks.createProfileRepository).toHaveBeenCalledWith(owner.username, "gh-token");
    expect(result.ok).toBe(true);
    expect(mocks.putReadme).toHaveBeenCalled();
  });

  it("publishes when the preview SHA still matches", async () => {
    const owner = user();
    mocks.requireUser.mockResolvedValue(owner);
    mocks.db.skin.findFirst.mockResolvedValue(ownSkin(owner));
    mocks.db.skinVersion.create.mockResolvedValue({});
    mocks.db.deployment.create.mockResolvedValue({});
    mocks.db.user.update.mockResolvedValue({});

    const result = await applyDeployment({
      skinId: "skin-a",
      expectedSha: "remote-sha",
      createRepo: false,
      confirmed: true,
    });

    expect(result.ok).toBe(true);
    expect(mocks.putReadme).toHaveBeenCalledWith(
      expect.objectContaining({ sha: "remote-sha", token: "gh-token" }),
    );
  });

  it("records a failed deployment when GitHub rejects the commit", async () => {
    const owner = user();
    mocks.requireUser.mockResolvedValue(owner);
    mocks.db.skin.findFirst.mockResolvedValue(ownSkin(owner));
    mocks.db.deployment.create.mockResolvedValue({});
    mocks.putReadme.mockRejectedValue(new GithubApiError("GitHub says no.", 422));

    const result = await applyDeployment({
      skinId: "skin-a",
      expectedSha: "remote-sha",
      createRepo: false,
      confirmed: true,
    });

    expect(result).toEqual({ ok: false, error: "GitHub says no." });
    expect(mocks.db.deployment.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ status: "failed", error: "GitHub says no." }),
    });
  });
});
