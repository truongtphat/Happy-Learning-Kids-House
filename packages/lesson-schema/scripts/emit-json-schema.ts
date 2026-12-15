import { mkdirSync, writeFileSync } from 'node:fs';

import { z } from 'zod';

import { lessonPackSchema } from '../src/lesson-pack';

mkdirSync('dist', { recursive: true });
writeFileSync(
  'dist/lesson-pack.schema.json',
  JSON.stringify(z.toJSONSchema(lessonPackSchema, { unrepresentable: 'any' }), null, 2),
);
console.log('OK: wrote dist/lesson-pack.schema.json');
