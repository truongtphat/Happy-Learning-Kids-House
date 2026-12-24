import { readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

import { ACTIVITY_TYPES_FILE, activityTypesJson } from './activity-types-json';

it('the API has the current list of question formats', () => {
  const written = readFileSync(ACTIVITY_TYPES_FILE, 'utf8').replaceAll('\r\n', '\n');
  expect(written, 'Run: pnpm --filter @dreamylearn/lesson-schema build').toBe(activityTypesJson());
});
