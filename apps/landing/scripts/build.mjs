import { cp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDirectory = path.join(appDirectory, 'src');
const outputDirectory = path.join(appDirectory, 'dist');

const headers = `/*
  Content-Security-Policy: default-src 'none'; style-src 'self'; img-src 'self'; script-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
`;

await rm(outputDirectory, { recursive: true, force: true });
await cp(sourceDirectory, outputDirectory, {
  recursive: true,
  filter: (source) => !source.endsWith('.test.ts'),
});
await writeFile(path.join(outputDirectory, '_headers'), headers);
