import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/redirects";

describe("safeNextPath", () => {
  it("keeps internal paths and their query", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("/dashboard/themes?tab=public")).toBe(
      "/dashboard/themes?tab=public",
    );
  });

  it("rejects protocol-relative and backslash redirects", () => {
    expect(safeNextPath("//evil.example")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.example")).toBe("/dashboard");
    expect(safeNextPath("https://evil.example")).toBe("/dashboard");
  });

  it("rejects encoded protocol-relative redirects", () => {
    expect(safeNextPath(decodeURIComponent("%2F%2Fevil.example"))).toBe("/dashboard");
  });

  it("falls back for empty or malformed values", () => {
    expect(safeNextPath(undefined)).toBe("/dashboard");
    expect(safeNextPath("")).toBe("/dashboard");
    expect(safeNextPath("/dashboard\nLocation: https://evil.example")).toBe("/dashboard");
  });
});
