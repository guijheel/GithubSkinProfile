import { describe, expect, it } from "vitest";
import { diffStats } from "@/lib/diff";

describe("diffStats", () => {
  it("detects an unchanged README", () => {
    const result = diffStats("# Hello\n\nWorld", "# Hello\n\nWorld");
    expect(result.unchanged).toBe(true);
    expect(result.added).toBe(0);
    expect(result.removed).toBe(0);
  });

  it("counts added and removed lines", () => {
    const result = diffStats("line one\nline two", "line one\nline three\nline four");
    expect(result.added).toBe(2);
    expect(result.removed).toBe(1);
    expect(result.unchanged).toBe(false);
    expect(result.previousLines).toBe(2);
    expect(result.nextLines).toBe(3);
  });

  it("treats an initial README as all additions", () => {
    const result = diffStats("", "# New\n\nContent");
    expect(result.previousLines).toBe(0);
    expect(result.added).toBe(3);
    expect(result.removed).toBe(0);
  });

  it("handles duplicate lines without double counting", () => {
    const result = diffStats("a\na\na", "a\na");
    expect(result.added).toBe(0);
    expect(result.removed).toBe(1);
  });
});
