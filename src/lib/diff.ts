export type DiffStats = {
  added: number;
  removed: number;
  unchanged: boolean;
  previousLines: number;
  nextLines: number;
};

/** Line-level change summary — enough for a confirmation dialog. */
export function diffStats(previous: string, next: string): DiffStats {
  const oldLines = previous ? previous.split("\n") : [];
  const newLines = next ? next.split("\n") : [];
  const counts = new Map<string, number>();
  for (const line of oldLines) counts.set(line, (counts.get(line) ?? 0) + 1);

  let added = 0;
  for (const line of newLines) {
    const count = counts.get(line) ?? 0;
    if (count > 0) counts.set(line, count - 1);
    else added += 1;
  }

  let removed = 0;
  for (const count of counts.values()) removed += count;

  return {
    added,
    removed,
    unchanged: added === 0 && removed === 0,
    previousLines: oldLines.length,
    nextLines: newLines.length,
  };
}
