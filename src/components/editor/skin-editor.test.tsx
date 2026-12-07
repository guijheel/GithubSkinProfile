import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SkinEditor } from "@/components/editor/skin-editor";
import { defaultSkinConfig } from "@/lib/skin/schema";

const mocks = vi.hoisted(() => ({
  updateSkin: vi.fn(),
  refresh: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock("@/server/actions/skins", () => ({ updateSkin: mocks.updateSkin }));
vi.mock("@/components/dashboard/apply-to-github", () => ({
  ApplyToGithub: () => <button type="button">Apply to GitHub</button>,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh, push: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.error } }));

const skin = {
  id: "skin-1",
  name: "My skin",
  description: "A description",
  config: defaultSkinConfig,
  isActive: true,
  isPublic: false,
  slug: "my-skin",
};

const profile = {
  username: "alice",
  name: "Alice",
  avatar: null,
  bio: null,
  location: null,
  blog: null,
  email: null,
};

const stats = { followers: 1, following: 2, repos: 3 };

function renderEditor() {
  return render(<SkinEditor skin={skin} profile={profile} stats={stats} />);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.updateSkin.mockResolvedValue({ ok: true });
});

describe("SkinEditor", () => {
  it("starts clean with the save button disabled", () => {
    renderEditor();

    expect(screen.queryByText("Unsaved changes")).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: /saved/i }).disabled).toBe(true);
  });

  it("marks the skin dirty and saves it", async () => {
    const user = userEvent.setup();
    renderEditor();

    const name = screen.getByLabelText("Skin name");
    await user.clear(name);
    await user.type(name, "Renamed skin");

    expect(screen.getByText("Unsaved changes")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => expect(mocks.updateSkin).toHaveBeenCalledTimes(1));
    expect(mocks.updateSkin).toHaveBeenCalledWith({
      id: "skin-1",
      name: "Renamed skin",
      description: "A description",
      config: defaultSkinConfig,
    });
    await waitFor(() => expect(screen.queryByText("Unsaved changes")).toBeNull());
    expect(mocks.success).toHaveBeenCalledWith("Skin saved");
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it("saves with Ctrl+S and Cmd+S", async () => {
    const user = userEvent.setup();
    renderEditor();

    await user.type(screen.getByLabelText("Skin name"), "!");
    fireEvent.keyDown(window, { key: "s", ctrlKey: true });
    await waitFor(() => expect(mocks.updateSkin).toHaveBeenCalledTimes(1));

    await user.type(screen.getByLabelText("Skin name"), "?");
    fireEvent.keyDown(window, { key: "S", metaKey: true });
    await waitFor(() => expect(mocks.updateSkin).toHaveBeenCalledTimes(2));
  });

  it("refuses to save without a name", async () => {
    const user = userEvent.setup();
    renderEditor();

    await user.clear(screen.getByLabelText("Skin name"));
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(mocks.updateSkin).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalledWith("Give your skin a name.");
  });

  it("keeps the unsaved state when the server rejects the save", async () => {
    const user = userEvent.setup();
    mocks.updateSkin.mockResolvedValue({ ok: false, error: "Skin not found." });
    renderEditor();

    await user.type(screen.getByLabelText("Skin name"), "!");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith("Skin not found."));
    expect(screen.getByText("Unsaved changes")).toBeTruthy();
  });
});
