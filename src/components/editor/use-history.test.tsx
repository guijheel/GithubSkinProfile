import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useHistoryState } from "@/components/editor/use-history";

describe("useHistoryState", () => {
  it("undoes and redoes committed changes", () => {
    const { result } = renderHook(() => useHistoryState({ count: 0 }));

    act(() => result.current.setValue({ count: 1 }));
    act(() => result.current.setValue((previous) => ({ count: previous.count + 1 })));
    expect(result.current.value.count).toBe(2);

    act(() => result.current.undo());
    expect(result.current.value.count).toBe(1);
    act(() => result.current.undo());
    expect(result.current.value.count).toBe(0);
    expect(result.current.canUndo).toBe(false);

    act(() => result.current.redo());
    expect(result.current.value.count).toBe(1);
    expect(result.current.canRedo).toBe(true);
  });

  it("drops the redo stack after a new change", () => {
    const { result } = renderHook(() => useHistoryState(0));

    act(() => result.current.setValue(1));
    act(() => result.current.undo());
    expect(result.current.canRedo).toBe(true);
    act(() => result.current.setValue(5));

    expect(result.current.canRedo).toBe(false);
    expect(result.current.value).toBe(5);
  });

  it("ignores identical values and bounds the history", () => {
    const { result } = renderHook(() => useHistoryState(0, 2));

    act(() => result.current.setValue(0));
    expect(result.current.canUndo).toBe(false);

    act(() => result.current.setValue(1));
    act(() => result.current.setValue(2));
    act(() => result.current.setValue(3));
    act(() => result.current.undo());
    act(() => result.current.undo());
    expect(result.current.value).toBe(1);
    expect(result.current.canUndo).toBe(false);
  });

  it("resets the stacks when a value is restored", () => {
    const { result } = renderHook(() => useHistoryState("a"));

    act(() => result.current.setValue("b"));
    act(() => result.current.reset("z"));

    expect(result.current.value).toBe("z");
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
  });
});
