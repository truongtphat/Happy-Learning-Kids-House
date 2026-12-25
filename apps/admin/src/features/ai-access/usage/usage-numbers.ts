import type { Usage } from '../ai-access-api';

export const PERIODS = ['7', '30', '90'] as const;
export type Period = (typeof PERIODS)[number];

/** Below this a percentage would say more than we know. */
const ENOUGH = 5;
const DAY = 24 * 60 * 60 * 1000;
/** More rows of bars than this cannot be compared. */
export const MOST_CLIENTS = 4;

export type Share = { part: number; whole: number; percent?: number };
export type ClientDays = {
  /** Undefined for all the smaller ones together. */
  client?: string;
  isSaidByTool: boolean;
  calls: number[];
  total: number;
};
export type ToolRow = {
  tool: string;
  calls: number;
  errors: number;
  averageMs: number;
  lastDay: string;
};
export type PersonRow = {
  id: string;
  name: string;
  calls: number;
  made: number;
  accepted: number;
  declined: number;
  withdrawn: number;
  waiting: number;
  rounds?: number;
};

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10);

/** The server counts days in UTC. */
export function periodUntil(now: Date, period: Period): { from: string; to: string } {
  return { from: dayOf(now.getTime() - (Number(period) - 1) * DAY), to: dayOf(now.getTime()) };
}

export function daysBetween(from: string, to: string): string[] {
  const days: string[] = [];
  for (let time = Date.parse(from); time <= Date.parse(to); time += DAY) days.push(dayOf(time));
  return days;
}

export function shareOf(part: number, whole: number): Share {
  return whole < ENOUGH
    ? { part, whole }
    : { part, whole, percent: Math.round((part / whole) * 100) };
}

type Total = Usage['totals'][number];
const errorsOf = (total: Total) =>
  Number(total.problems) + Number(total.refused) + Number(total.failed);

export function summaryOf({ totals, work }: Usage) {
  const calls = sum(totals.map((total) => Number(total.calls)));
  const accepted = sum(work.map((row) => Number(row.accepted)));
  const declined = sum(work.map((row) => Number(row.declined)));
  return {
    calls,
    errors: shareOf(sum(totals.map(errorsOf)), calls),
    made: sum(work.map((row) => Number(row.made))),
    withdrawn: sum(work.map((row) => Number(row.withdrawn))),
    // Only what someone decided: taking bad work back does not make the share better.
    accepted: shareOf(accepted, accepted + declined),
  };
}

function groupBy<T>(items: readonly T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

/** Calls of every day, also of days without any, for each AI tool. */
export function clientDays({ from, to, totals }: Usage): ClientDays[] {
  const days = daysBetween(from, to);
  // A guest's tool may call itself "Codex", so it never joins the real one.
  const all = [...groupBy(totals, (total) => `${total.isSaidByTool} ${total.client}`).values()]
    .map((rows): ClientDays => {
      const calls = days.map((day) =>
        sum(rows.filter((row) => row.day === day).map((row) => Number(row.calls))),
      );
      const { client, isSaidByTool } = rows[0]!;
      return { client, isSaidByTool, calls, total: sum(calls) };
    })
    .sort((a, b) => b.total - a.total);
  if (all.length <= MOST_CLIENTS) return all.sort(byClient);

  const rest = all.slice(MOST_CLIENTS - 1);
  const calls = days.map((_day, index) => sum(rest.map((row) => row.calls[index]!)));
  return [
    ...all.slice(0, MOST_CLIENTS - 1).sort(byClient),
    { isSaidByTool: false, calls, total: sum(calls) },
  ];
}

const byClient = (a: ClientDays, b: ClientDays) => a.client!.localeCompare(b.client!);

export function toolRows({ totals }: Usage): ToolRow[] {
  return [...groupBy(totals, (total) => total.tool)]
    .map(([tool, rows]) => {
      const calls = sum(rows.map((row) => Number(row.calls)));
      return {
        tool,
        calls,
        errors: sum(rows.map(errorsOf)),
        averageMs: sum(rows.map((row) => Number(row.totalMs))) / calls,
        lastDay: rows
          .map((row) => row.day)
          .sort()
          .at(-1)!,
      };
    })
    .sort((a, b) => a.tool.localeCompare(b.tool));
}

/** By name on purpose: this is no ranking of people. */
export function personRows({ totals, work }: Usage, language: string): PersonRow[] {
  const ids = new Set([...totals, ...work].map((row) => row.personId));
  return [...ids]
    .map((id) => {
      const calls = totals.filter((total) => total.personId === id);
      const made = work.find((row) => row.personId === id);
      const accepted = Number(made?.accepted ?? 0);
      return {
        id,
        name: made?.person ?? calls[0]?.person ?? '',
        calls: sum(calls.map((total) => Number(total.calls))),
        made: Number(made?.made ?? 0),
        accepted,
        declined: Number(made?.declined ?? 0),
        withdrawn: Number(made?.withdrawn ?? 0),
        waiting: Number(made?.waiting ?? 0),
        rounds: accepted > 0 ? Number(made!.rounds) / accepted : undefined,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, language));
}

/** The next round number, so that the scale is easy to read. */
export function scaleTop(highest: number): number {
  if (highest <= 5) return 5;
  const step = 10 ** Math.floor(Math.log10(highest));
  return [1, 2, 5, 10].map((factor) => factor * step).find((top) => top >= highest)!;
}
