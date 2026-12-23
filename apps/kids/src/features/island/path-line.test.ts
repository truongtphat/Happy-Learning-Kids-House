import { describe, expect, it } from 'vitest';

import { COLUMN_WIDTH, pathLine, pathRows, pathSpot, ROW_HEIGHT } from './path-line';

const columnsOf = (count: number, columns: number) =>
  Array.from({ length: count }, (_, index) => pathSpot(index, columns).column);

/** The last two numbers of every command: where the line passes a stone. */
const stops = (line: string) =>
  line
    .split(/(?=[MQC])/)
    .map((command) => command.slice(1).split(' ').map(Number).slice(-2) as [number, number]);

describe('pathSpot', () => {
  it('alternates the direction of the rows', () => {
    expect(columnsOf(5, 2)).toEqual([0, 1, 1, 0, 0]);
    expect(columnsOf(8, 3)).toEqual([0, 1, 2, 2, 1, 0, 0, 1]);
    expect(columnsOf(8, 4)).toEqual([0, 1, 2, 3, 3, 2, 1, 0]);
  });
});

describe('pathLine', () => {
  it('needs two stones', () => {
    for (const columns of [2, 3, 4]) expect(pathLine(1, columns)).toBe('');
  });

  it.each([2, 3, 4].flatMap((columns) => [2, 5, 8].map((count) => [count, columns] as const)))(
    'passes %i stones in %i columns in order',
    (count, columns) => {
      const line = stops(pathLine(count, columns));
      expect(line).toHaveLength(count);
      line.forEach(([x, y], index) => {
        const { row, column } = pathSpot(index, columns);
        expect(Math.floor(x / COLUMN_WIDTH)).toBe(column);
        expect(Math.floor(y / ROW_HEIGHT)).toBe(row);
      });
      expect(Math.max(...line.map(([, y]) => y))).toBeLessThan(
        pathRows(count, columns) * ROW_HEIGHT,
      );
    },
  );
});
