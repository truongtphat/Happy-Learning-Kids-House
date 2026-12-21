import { existsSync, readFileSync } from 'node:fs';
import { appendFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { type ArtPrompts, formatLogLine, selectSlugs } from '../src/art-prompts';

const CONTENT_DIR = join(import.meta.dirname, '..');
export const ART_DIR = join(CONTENT_DIR, 'art');
export const REPO_ROOT = resolve(CONTENT_DIR, '..');
export const LOCAL_DIR = join(REPO_ROOT, '.local');
const PROMPT_LOG = join(ART_DIR, 'prompt-log.jsonl');

export type ArtArguments = {
  slugs: string[];
  force: boolean;
  reference?: string;
  noReference: boolean;
  outDir?: string;
};

export function loadPrompts(): ArtPrompts {
  return JSON.parse(readFileSync(join(ART_DIR, 'prompts.json'), 'utf8')) as ArtPrompts;
}

export function resolveFromCwd(argument: string): string {
  return resolve(process.env.INIT_CWD ?? process.cwd(), argument);
}

function resolveOutDir(argument: string | undefined): string | undefined {
  return argument ? resolveFromCwd(argument) : undefined;
}

export function parseArguments(prompts: ArtPrompts): ArtArguments {
  const args = process.argv.slice(2);
  return {
    slugs: selectSlugs(
      prompts,
      args.filter((arg) => !arg.startsWith('--')),
    ),
    force: args.includes('--force'),
    reference: args.find((arg) => arg.startsWith('--reference='))?.split('=')[1],
    noReference: args.includes('--no-reference'),
    outDir: resolveOutDir(args.find((arg) => arg.startsWith('--out='))?.split('=')[1]),
  };
}

export function artExists(slug: string, dir = ART_DIR): boolean {
  return existsSync(join(dir, `${slug}.webp`));
}

export async function logPrompt(
  tool: string,
  slug: string,
  prompt: string,
  reference: string | null,
) {
  await appendFile(
    PROMPT_LOG,
    formatLogLine({
      date: new Date().toISOString().slice(0, 10),
      slug,
      tool,
      prompt,
      reference,
      file: `${slug}.webp`,
    }),
  );
}
