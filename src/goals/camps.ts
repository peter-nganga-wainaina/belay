// The camp rules for a goal's steps, bottom (index 0) to top. The database keeps these
// rules (see the create_goals migration); this copy lets screens show only the actions the
// database will accept, and lets the fake behave like the real thing.

type Camp = { doneAt: Date | null };

export type Direction = 'lower' | 'higher';

/** Done camps are always the lowest, so their count is the current camp's index. */
export function currentCampIndex(steps: readonly Camp[]): number {
  return steps.filter((step) => step.doneAt !== null).length;
}

/** Where a step asked for at `atIndex` really goes: never below the current camp. */
export function placementIndex(steps: readonly Camp[], atIndex?: number): number {
  const last = steps.length;
  return Math.max(currentCampIndex(steps), Math.min(atIndex ?? last, last));
}

export function canMove(steps: readonly Camp[], index: number, direction: Direction): boolean {
  const target = index + (direction === 'lower' ? -1 : 1);
  return (
    steps[index]?.doneAt === null && target >= currentCampIndex(steps) && target < steps.length
  );
}

export function canRemove(steps: readonly Camp[], index: number): boolean {
  return steps[index]?.doneAt === null && steps.length > 1;
}

export function canComplete(steps: readonly Camp[], index: number): boolean {
  return index === currentCampIndex(steps);
}
