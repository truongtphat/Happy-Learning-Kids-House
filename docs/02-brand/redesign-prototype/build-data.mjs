// Regenerates data.js from the real lessons and app texts: node docs/02-brand/redesign-prototype/build-data.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../../..');
const json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));

const catalog = json('content/catalog.json');
const lessons = {};
for (const island of catalog.islands)
  for (const level of island.levels ?? [])
    for (const { lessonId } of level.lessons)
      lessons[lessonId] = json(`content/seed/${lessonId}/lesson.json`);

const text = (app) => ({
  en: json(`apps/${app}/src/locales/en.json`),
  vi: json(`apps/${app}/src/locales/vi.json`),
});
const data = { catalog, lessons, kidsText: text('kids'), studioText: text('admin') };
writeFileSync(join(here, 'data.js'), `window.DATA = ${JSON.stringify(data)};\n`);
