import { join } from 'node:path';

import { buildPacks } from '../src/build-packs';

const contentDir = join(import.meta.dirname, '..');
const outDir = join(contentDir, '..', 'apps', 'kids', 'public', 'packs');
const result = buildPacks(contentDir, outDir);
console.log(
  `OK: built ${result.lessons} lesson packs and ${result.scenes} scenes (${result.files} files)`,
);
