import { countPlay } from './daily-play-storage';

let isOpen = false;

/** While it is open, the time of the day also counts as Art corner time. */
export function setArtOpen(open: boolean): void {
  isOpen = open;
}

export function isArtOpen(): boolean {
  return isOpen;
}

/** Call it once a day for each drawing the child worked on. Nothing about the drawing is kept. */
export function countDrawing(childId: string): void {
  countPlay(childId, { seconds: 0, drawings: 1 });
}
