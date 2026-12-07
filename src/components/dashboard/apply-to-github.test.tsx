import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApplyToGithub } from "@/components/dashboard/apply-to-github";

const mocks = vi.hoisted(() => ({
  prepareDeployment: vi.fn(),
  applyDeployment: vi.fn(),
  refresh: vi.fn(),
  success: vi.fn(),
}));

vi.mock("@/server/actions/deploy", () => ({
  prepareDeployment: mocks.prepareDeployment,
  applyDeployment: mocks.applyDeployment,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh, push: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: vi.fn() } }));

const preview = {
  repository: "alice/alice",
  repoUrl: "https://github.com/alice/alice",
  repoExists: true,
  repoPrivate: false,
  branch: "main",
  currentReadme: "# Old profile",
  nextReadme: "# New profile\n\nHello",
  sha: "sha-old",
  diff: { added: 2, removed: 1, unchanged: false, previousLines: 4, nextLines: 5 },
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ApplyToGithub", () => {
  it("shows the diff and refuses to publish without acknowledgment", async () => {
    const user = userEvent.setup();
    mocks.prepareDeployment.mockResolvedValue({ ok: true, data: preview });

    render(<ApplyToGithub skinId="skin-1" />);
    await user.click(screen.getByRole("button", { name: /apply to github/i }));

    expect(await screen.findByText("Repository found")).toBeTruthy();
    expect(screen.getByText("+2")).toBeTruthy();
    expect(screen.getByText("-1")).toBeTruthy();
    expect(mocks.prepareDeployment).toHaveBeenCalledWith("skin-1");

    const publish = screen.getByRole<HTMLButtonElement>("button", { name: /publish readme/i });
    expect(publish.disabled).toBe(true);

    // Ticking the explicit consent unlocks the write.
    await user.click(screen.getByRole("checkbox"));
    expect(publish.disabled).toBe(false);

    mocks.applyDeployment.mockResolvedValue({
      ok: true,
      data: {
        commitUrl: "https://github.com/alice/alice/commit/abc1234",
        commitSha: "abc1234def",
        repoUrl: "https://github.com/alice/alice",
        repository: "alice/alice",
      },
    });
    await user.click(publish);

    expect(mocks.applyDeployment).toHaveBeenCalledWith({
      skinId: "skin-1",
      expectedSha: "sha-old",
      createRepo: false,
      confirmed: true,
    });
    expect(await screen.findByText("Published successfully")).toBeTruthy();
    expect(mocks.success).toHaveBeenCalled();
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it("shows the deployment error without publishing", async () => {
    const user = userEvent.setup();
    mocks.prepareDeployment.mockResolvedValue({
      ok: false,
      error: "GitHub is not connected. Reconnect your account to publish.",
    });

    render(<ApplyToGithub skinId="skin-1" />);
    await user.click(screen.getByRole("button", { name: /apply to github/i }));

    expect(await screen.findByText("Deployment blocked")).toBeTruthy();
    expect(screen.getByText(/GitHub is not connected/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /open github integration/i })).toBeTruthy();
    expect(mocks.applyDeployment).not.toHaveBeenCalled();
  });

  it("keeps publishing disabled while the README is unchanged", async () => {
    const user = userEvent.setup();
    mocks.prepareDeployment.mockResolvedValue({
      ok: true,
      data: {
        ...preview,
        diff: { ...preview.diff, added: 0, removed: 0, unchanged: true },
      },
    });

    render(<ApplyToGithub skinId="skin-1" />);
    await user.click(screen.getByRole("button", { name: /apply to github/i }));
    await user.click(await screen.findByRole("checkbox"));

    expect(screen.getByRole<HTMLButtonElement>("button", { name: /publish readme/i }).disabled).toBe(
      true,
    );
    expect(screen.getByText(/already matches this skin/)).toBeTruthy();
  });
});
