import { afterEach, describe, expect, it } from "vitest";
import { githubApiBaseUrl } from "@/lib/env";

const originalStub = process.env.E2E_STUB;
const originalBase = process.env.GITHUB_API_BASE_URL;

function restore() {
  if (originalStub === undefined) delete process.env.E2E_STUB;
  else process.env.E2E_STUB = originalStub;
  if (originalBase === undefined) delete process.env.GITHUB_API_BASE_URL;
  else process.env.GITHUB_API_BASE_URL = originalBase;
}

afterEach(restore);

describe("githubApiBaseUrl", () => {
  it("uses api.github.com by default", () => {
    delete process.env.E2E_STUB;
    delete process.env.GITHUB_API_BASE_URL;
    expect(githubApiBaseUrl()).toBe("https://api.github.com");
  });

  it("ignores GITHUB_API_BASE_URL unless E2E_STUB is exactly 1", () => {
    delete process.env.E2E_STUB;
    process.env.GITHUB_API_BASE_URL = "http://127.0.0.1:4010";
    expect(githubApiBaseUrl()).toBe("https://api.github.com");

    process.env.E2E_STUB = "true";
    expect(githubApiBaseUrl()).toBe("https://api.github.com");
  });

  it("uses the local stub when E2E_STUB=1", () => {
    process.env.E2E_STUB = "1";
    process.env.GITHUB_API_BASE_URL = "http://127.0.0.1:4010";
    expect(githubApiBaseUrl()).toBe("http://127.0.0.1:4010");
  });

  it("falls back to GitHub when the stub flag has no URL", () => {
    process.env.E2E_STUB = "1";
    delete process.env.GITHUB_API_BASE_URL;
    expect(githubApiBaseUrl()).toBe("https://api.github.com");
  });

  it("strips a trailing slash", () => {
    process.env.E2E_STUB = "1";
    process.env.GITHUB_API_BASE_URL = "http://127.0.0.1:4010/";
    expect(githubApiBaseUrl()).toBe("http://127.0.0.1:4010");
  });
});
