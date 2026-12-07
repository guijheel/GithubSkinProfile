import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeImporter } from "@/components/themes/theme-importer";
import { BUILTIN_THEMES } from "@/lib/themes/builtin";

const mocks = vi.hoisted(() => ({
  previewRemoteTheme: vi.fn(),
  importTheme: vi.fn(),
  push: vi.fn(),
  success: vi.fn(),
}));

vi.mock("@/server/actions/themes", () => ({
  previewRemoteTheme: mocks.previewRemoteTheme,
  importTheme: mocks.importTheme,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: vi.fn() } }));

function fileInput(container: HTMLElement) {
  const input = container.querySelector('input[type="file"]');
  if (!(input instanceof HTMLInputElement)) throw new Error("file input not rendered");
  return input;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ThemeImporter", () => {
  it("rejects a theme file that embeds a script", async () => {
    const user = userEvent.setup();
    const { container } = render(<ThemeImporter />);

    const file = new File(['{"name":"Evil","payload":"<script>alert(1)</script>"}'], "theme.json", {
      type: "application/json",
    });
    await user.upload(fileInput(container), file);

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Script content is not allowed in a theme file.",
    );
    expect(screen.queryByText("Valid theme")).toBeNull();
    expect(mocks.importTheme).not.toHaveBeenCalled();
  });

  it("rejects non-JSON content", async () => {
    const user = userEvent.setup();
    const { container } = render(<ThemeImporter />);

    await user.upload(fileInput(container), new File(["not json"], "theme.json"));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "This file is not valid JSON.",
    );
  });

  it("surfaces the server refusal for a non-HTTPS URL", async () => {
    const user = userEvent.setup();
    mocks.previewRemoteTheme.mockResolvedValue({
      ok: false,
      error: "Only https URLs are supported.",
    });

    render(<ThemeImporter />);
    await user.click(screen.getByRole("button", { name: /^url$/i }));
    await user.type(screen.getByLabelText("Public theme URL"), "http://example.com/theme.json");
    await user.click(screen.getByRole("button", { name: /fetch theme/i }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Only https URLs are supported.",
    );
    expect(mocks.previewRemoteTheme).toHaveBeenCalledWith({
      kind: "url",
      url: "http://example.com/theme.json",
    });
    expect(screen.queryByText("Valid theme")).toBeNull();
  });

  it("previews and imports a valid theme file", async () => {
    const user = userEvent.setup();
    const builtin = BUILTIN_THEMES[0];
    if (!builtin) throw new Error("expected builtin themes");

    const { container } = render(<ThemeImporter />);
    const file = new File([JSON.stringify(builtin.theme)], "theme.json", {
      type: "application/json",
    });
    await user.upload(fileInput(container), file);

    expect(await screen.findByText("Valid theme")).toBeTruthy();

    mocks.importTheme.mockResolvedValue({ ok: true, data: { id: "theme-1" } });
    await user.click(screen.getByRole("button", { name: /add to my themes/i }));

    expect(mocks.importTheme).toHaveBeenCalledWith({
      document: expect.objectContaining({ name: builtin.theme.name }),
      source: "file:theme.json",
    });
    expect(mocks.push).toHaveBeenCalledWith("/dashboard/themes/theme-1");
  });
});
