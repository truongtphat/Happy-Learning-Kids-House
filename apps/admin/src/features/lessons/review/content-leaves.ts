export type Leaf = { path: string; value: string };

/** Every value in the content with its place, for example `activities.0.prompt.en`. */
export function leavesOf(value: unknown, path = ''): Leaf[] {
  if (value === null || value === undefined) return [];
  if (typeof value !== 'object') return [{ path, value: String(value) }];
  return Object.entries(value).flatMap(([key, child]) =>
    leavesOf(child, path === '' ? key : `${path}.${key}`),
  );
}

/** The names of the path without numbers and language, for example `choices_label`. */
export function fieldOf(path: string): string {
  return path
    .split('.')
    .filter((part) => !/^\d+$/.test(part))
    .join('_');
}

/** Its number in a list, counted from 1. */
export function numberOf(path: string): number | undefined {
  const index = path
    .split('.')
    .filter((part) => /^\d+$/.test(part))
    .at(-1);
  return index === undefined ? undefined : Number(index) + 1;
}
