import { describe, expect, it } from 'vitest';

import { buildUsage, buildUsageTotal, buildUsageWork } from './testing';
import {
  clientDays,
  periodUntil,
  personRows,
  scaleTop,
  shareOf,
  summaryOf,
  toolRows,
} from './usage-numbers';

describe('shareOf', () => {
  it('gives a percentage only with enough decisions', () => {
    expect(shareOf(8, 10)).toEqual({ part: 8, whole: 10, percent: 80 });
    expect(shareOf(4, 4)).toEqual({ part: 4, whole: 4 });
    expect(shareOf(0, 0)).toEqual({ part: 0, whole: 0 });
  });
});

it('counts days in UTC, today included', () => {
  expect(periodUntil(new Date('2026-12-25T23:30:00Z'), '7')).toEqual({
    from: '2026-12-19',
    to: '2026-12-25',
  });
});

it('does not let withdrawn or waiting work change the share of accepted work', () => {
  const work = [buildUsageWork({ made: 30, accepted: 3, declined: 3, withdrawn: 20, waiting: 4 })];
  expect(summaryOf(buildUsage({ work }))).toMatchObject({
    made: 30,
    withdrawn: 20,
    accepted: { part: 3, whole: 6, percent: 50 },
  });
});

describe('clientDays', () => {
  const total = buildUsageTotal;

  it('keeps days without calls, and a guest tool apart from the real one', () => {
    const totals = [
      total({ day: '2026-12-23', calls: 2 }),
      total({ day: '2026-12-23', calls: 3, tool: 'get_guide' }),
      total({ day: '2026-12-25', calls: 1 }),
      total({ day: '2026-12-24', calls: 7, isSaidByTool: true }),
    ];
    const usage = buildUsage({ from: '2026-12-23', to: '2026-12-25', totals });
    expect(clientDays(usage).map(({ isSaidByTool, calls }) => [isSaidByTool, calls])).toEqual([
      [true, [0, 7, 0]],
      [false, [5, 0, 1]],
    ]);
  });

  it('puts the smaller ones together', () => {
    const totals = ['E', 'D', 'C', 'B', 'A'].map((client, index) =>
      total({ client, calls: index + 1 }),
    );
    const rows = clientDays(buildUsage({ totals }));
    expect(rows.map(({ client, total: calls }) => [client, calls])).toEqual([
      ['A', 5],
      ['B', 4],
      ['C', 3],
      [undefined, 3],
    ]);
  });
});

it('adds up each tool', () => {
  const totals = [
    buildUsageTotal({ day: '2026-12-25', calls: 1, totalMs: 100, problems: 1 }),
    buildUsageTotal({ day: '2026-12-20', calls: 3, totalMs: 300, refused: 1, failed: 1 }),
  ];
  expect(toolRows(buildUsage({ totals }))).toEqual([
    { tool: 'create_lesson', calls: 4, errors: 3, averageMs: 100, lastDay: '2026-12-25' },
  ]);
});

it('sorts people by name, not by numbers', () => {
  const totals = [
    buildUsageTotal({ personId: 'b', person: 'Đào', calls: 900 }),
    buildUsageTotal({ personId: 'a', person: 'An', calls: 1 }),
  ];
  const work = [buildUsageWork({ personId: 'b', person: 'Đào', accepted: 2, rounds: 5 })];
  const rows = personRows(buildUsage({ totals, work }), 'vi');
  expect(rows.map(({ name, rounds }) => [name, rounds])).toEqual([
    ['An', undefined],
    ['Đào', 2.5],
  ]);
});

it('ends the scale at a round number', () => {
  expect([0, 5, 6, 11, 21, 60, 100, 101].map(scaleTop)).toEqual([5, 5, 10, 20, 50, 100, 100, 200]);
});
