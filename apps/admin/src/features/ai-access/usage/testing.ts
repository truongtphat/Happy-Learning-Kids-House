import type { Usage } from '../ai-access-api';

/** For tests. */
export const buildUsageTotal = (
  changes: Partial<Usage['totals'][number]> = {},
): Usage['totals'][number] => ({
  day: '2026-12-25',
  personId: 'p1',
  person: 'Lan',
  client: 'Codex',
  isSaidByTool: false,
  tool: 'create_lesson',
  calls: 1,
  problems: 0,
  refused: 0,
  failed: 0,
  totalMs: 100,
  ...changes,
});

export const buildUsageWork = (
  changes: Partial<Usage['work'][number]> = {},
): Usage['work'][number] => ({
  personId: 'p1',
  person: 'Lan',
  made: 0,
  waiting: 0,
  accepted: 0,
  declined: 0,
  withdrawn: 0,
  rounds: 0,
  ...changes,
});

export const buildUsage = (changes: Partial<Usage> = {}): Usage => ({
  from: '2026-12-19',
  to: '2026-12-25',
  totals: [],
  problems: [],
  work: [],
  ...changes,
});
