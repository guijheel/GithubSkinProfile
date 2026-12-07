"use client";

import { useCallback, useState } from "react";

type HistoryState<T> = {
  value: T;
  past: T[];
  future: T[];
};

/**
 * State with undo/redo. Every committed change keeps the previous value on the
 * undo stack (bounded, so a long editing session cannot grow the heap).
 */
export function useHistoryState<T>(initial: T, limit = 50) {
  const [history, setHistory] = useState<HistoryState<T>>({
    value: initial,
    past: [],
    future: [],
  });

  const setValue = useCallback(
    (update: T | ((previous: T) => T)) => {
      setHistory((current) => {
        const next =
          typeof update === "function" ? (update as (previous: T) => T)(current.value) : update;
        if (Object.is(next, current.value)) return current;
        return {
          value: next,
          past: [...current.past, current.value].slice(-limit),
          future: [],
        };
      });
    },
    [limit],
  );

  const undo = useCallback(() => {
    setHistory((current) => {
      const previous = current.past.at(-1);
      if (previous === undefined) return current;
      return {
        value: previous,
        past: current.past.slice(0, -1),
        future: [current.value, ...current.future].slice(0, limit),
      };
    });
  }, [limit]);

  const redo = useCallback(() => {
    setHistory((current) => {
      const next = current.future[0];
      if (next === undefined) return current;
      return {
        value: next,
        past: [...current.past, current.value].slice(-limit),
        future: current.future.slice(1),
      };
    });
  }, [limit]);

  /** Replaces the value and clears the stacks (used after a save or a restore). */
  const reset = useCallback((value: T) => {
    setHistory({ value, past: [], future: [] });
  }, []);

  return {
    value: history.value,
    setValue,
    undo,
    redo,
    reset,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
