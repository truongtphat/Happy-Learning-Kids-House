import { LOCAL_CHILD_ID } from './progress-types';

type WhoseDrawings = { childId: string } | { exceptChildId?: string };

/** Drawings on this device: of one child, or of all but one. They are saved nowhere else. */
export async function countDrawings(whose: WhoseDrawings): Promise<number> {
  try {
    const { progressDatabase: db } = await import('./db');
    return await db.drawings
      .filter(({ childId }) =>
        'childId' in whose
          ? childId === whose.childId
          : childId !== LOCAL_CHILD_ID && childId !== whose.exceptChildId,
      )
      .count();
  } catch {
    // Without storage there are no drawings to lose.
    return 0;
  }
}
