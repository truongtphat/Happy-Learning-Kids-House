import { mkdirSync, writeFileSync } from 'node:fs';

import { z } from 'zod';

import { artCornerSchema } from '../src/art-corner';
import { lessonPackSchema } from '../src/lesson-pack';
import { sceneSchema } from '../src/scene';

// 'input' leaves fields with a default optional, as an author may write them.
const SCHEMAS = [
  { name: 'lesson-pack', schema: lessonPackSchema, io: 'output' },
  { name: 'scene', schema: sceneSchema, io: 'input' },
  { name: 'art-corner', schema: artCornerSchema, io: 'output' },
] as const;

mkdirSync('dist', { recursive: true });
for (const { name, schema, io } of SCHEMAS) {
  const file = `dist/${name}.schema.json`;
  writeFileSync(
    file,
    JSON.stringify(z.toJSONSchema(schema, { unrepresentable: 'any', io }), null, 2),
  );
  console.log(`OK: wrote ${file}`);
}
