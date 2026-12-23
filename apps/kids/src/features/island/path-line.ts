export type PathSpot = { row: number; column: number };

/** One row in px: stone, stars, three lines of title and the free space to the next row. */
export const ROW_HEIGHT = 220;
/** Every second stone stands a little lower, so the path winds. */
export const STONE_DROP = 12;
/** From the top of a spot to the middle of its stone. */
const STONE_MIDDLE = 48;
/** The line uses its own horizontal scale and is stretched to the real width by the SVG. */
export const COLUMN_WIDTH = 100;

/** Rows alternate direction, like a path that turns back at each end. */
export function pathSpot(index: number, columns: number): PathSpot {
  const row = Math.floor(index / columns);
  const step = index % columns;
  return { row, column: row % 2 === 0 ? step : columns - 1 - step };
}

export function pathRows(count: number, columns: number): number {
  return Math.ceil(count / columns);
}

export function stoneDrop(index: number): number {
  return index % 2 === 0 ? 0 : STONE_DROP;
}

/** SVG path data through the middle of every stone; empty when there is nothing to connect. */
export function pathLine(count: number, columns: number): string {
  if (count < 2) return '';
  const points = Array.from({ length: count }, (_, index) => {
    const { row, column } = pathSpot(index, columns);
    return {
      row,
      x: (column + 0.5) * COLUMN_WIDTH,
      y: row * ROW_HEIGHT + stoneDrop(index) + STONE_MIDDLE,
    };
  });
  return points
    .map((to, index) => {
      const from = points[index - 1];
      if (!from) return `M${to.x} ${to.y}`;
      if (from.row === to.row) {
        const bend = index % 2 === 0 ? -14 : 14;
        return `Q${(from.x + to.x) / 2} ${(from.y + to.y) / 2 + bend} ${to.x} ${to.y}`;
      }
      // Turns outside the last stone, so the line does not run through its title.
      const outside = from.x + (from.row % 2 === 0 ? 1 : -1) * COLUMN_WIDTH * 0.6;
      return `C${outside} ${from.y + 20} ${outside} ${to.y - 20} ${to.x} ${to.y}`;
    })
    .join('');
}
