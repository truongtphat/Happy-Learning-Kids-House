import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { buildLessonPack, SAMPLE_ACTIVITIES } from '../testing/build-lesson-pack';
import { validateLessonPack } from '../validate';
import { type Activity, ACTIVITY_TYPES } from '.';

type Examples = {
  good: { name: string; activity: Activity }[];
  bad: { name: string; path: string; activity: Activity }[];
};

const folder = new URL('../testing/lessons/', import.meta.url);

function readExamples(type: string): Examples {
  return JSON.parse(readFileSync(new URL(`${type}.json`, folder), 'utf8')) as Examples;
}

// A lesson of only own words is refused, so each example has an ordinary question after it.
const COMPANION: Activity = { ...SAMPLE_ACTIVITIES['tap-choice'], id: 'companion' };

const check = (activity: Activity) =>
  validateLessonPack(buildLessonPack({ activities: [activity, COMPANION] }));

it('has examples for every format, and no others', () => {
  const files = readdirSync(folder).map((file) => file.replace('.json', ''));
  expect(files.sort()).toEqual([...ACTIVITY_TYPES].sort());
});

describe.each(ACTIVITY_TYPES)('%s', (type) => {
  const { good, bad } = readExamples(type);

  it.each(good)('accepts: $name', ({ activity }) => {
    expect(activity.type).toBe(type);
    expect(check(activity)).toMatchObject({ ok: true });
  });

  it.each(bad)('refuses: $name', ({ activity, path }) => {
    expect(activity.type).toBe(type);
    const result = check(activity);
    if (result.ok) throw new Error('was accepted');
    // Exactly one problem, so the example shows what its name says.
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain(`activities.0.${path}:`);
  });
});
