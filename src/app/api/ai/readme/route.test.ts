import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/ai/readme/route";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  generate: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/ai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai")>();
  return { ...actual, generateReadmeMarkdown: mocks.generate };
});

const validBody = {
  role: "Frontend engineer",
  skills: "TypeScript, React",
  tone: "professional",
};

function request(body: unknown, init: RequestInit = {}) {
  return new Request("http://localhost:3000/api/ai/readme", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    ...init,
  });
}

let sequence = 0;
function signedInUser() {
  sequence += 1;
  return { id: `ai-user-${sequence}`, username: "alice" };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getCurrentUser.mockResolvedValue(signedInUser());
  mocks.generate.mockResolvedValue("## About me\nHello");
});

describe("POST /api/ai/readme", () => {
  it("rejects a body larger than 16 KiB", async () => {
    // The size check happens before anything is parsed, on the declared length.
    const oversized = {
      headers: new Headers({ "content-length": "17000" }),
      json: async () => ({}),
    } as unknown as Request;

    const response = await POST(oversized);

    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: "Request body is too large." });
    expect(mocks.getCurrentUser).not.toHaveBeenCalled();
  });

  it("requires a session", async () => {
    mocks.getCurrentUser.mockResolvedValue(null);
    const response = await POST(request(validBody));
    expect(response.status).toBe(401);
  });

  it("rejects an invalid payload with 422", async () => {
    const response = await POST(request({ role: "x", skills: "" }));
    expect(response.status).toBe(422);
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it("returns 503 when the AI provider is not configured", async () => {
    const { AiNotConfiguredError } = await import("@/lib/ai");
    mocks.generate.mockRejectedValue(new AiNotConfiguredError());

    const response = await POST(request(validBody));

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ code: "AI_NOT_CONFIGURED" });
  });

  it("returns the generated markdown", async () => {
    const response = await POST(request(validBody));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ markdown: "## About me\nHello" });
  });

  it("limits one user to 5 generations per minute", async () => {
    const user = signedInUser();
    mocks.getCurrentUser.mockResolvedValue(user);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await POST(request(validBody))).status).toBe(200);
    }
    const blocked = await POST(request(validBody));

    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
    expect(mocks.generate).toHaveBeenCalledTimes(5);
  });
});
