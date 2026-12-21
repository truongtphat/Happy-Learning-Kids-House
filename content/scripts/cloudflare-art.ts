import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { toArtWebp } from '../src/art-image';
import { buildPrompt } from '../src/art-prompts';
import {
  ART_DIR,
  artExists,
  loadPrompts,
  LOCAL_DIR,
  logPrompt,
  parseArguments,
  REPO_ROOT,
} from './art-shared';

const MODEL = '@cf/black-forest-labs/flux-1-schnell';
const STEPS = 8;
const REQUEST_TIMEOUT_MS = 120_000;
const RAW_DIR = join(LOCAL_DIR, 'cloudflare-raw');

type CloudflareReply = {
  success: boolean;
  errors?: { message: string }[];
  result?: { image?: string };
};

function readCredentials(): { accountId: string; token: string } {
  process.loadEnvFile(join(REPO_ROOT, '.env'));
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !token)
    throw new Error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in .env');
  return { accountId, token };
}

async function generateImage(prompt: string): Promise<Buffer> {
  const { accountId, token } = readCredentials();
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${MODEL}`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, steps: STEPS }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );
  const reply = (await response.json()) as CloudflareReply;
  const image = reply.result?.image;
  if (!reply.success || !image) {
    const reason =
      reply.errors?.map((error) => error.message).join('; ') ?? `HTTP ${response.status}`;
    throw new Error(reason);
  }
  return Buffer.from(image, 'base64');
}

async function main(): Promise<void> {
  const prompts = loadPrompts();
  const { slugs, force, outDir } = parseArguments(prompts);
  const targetDir = outDir ?? ART_DIR;
  await mkdir(RAW_DIR, { recursive: true });
  await mkdir(targetDir, { recursive: true });
  const failed: string[] = [];

  for (const slug of slugs) {
    if (!force && artExists(slug, targetDir)) {
      console.log(`skip ${slug} (already exists, use --force to redo)`);
      continue;
    }
    try {
      const prompt = buildPrompt(prompts, slug);
      const raw = await generateImage(prompt);
      await writeFile(join(RAW_DIR, `${slug}-raw.jpg`), raw);
      await writeFile(
        join(targetDir, `${slug}.webp`),
        await toArtWebp(raw, { coverWatermark: false }),
      );
      if (!outDir) await logPrompt('cloudflare-flux-1-schnell', slug, prompt, null);
      console.log(`saved ${join(targetDir, `${slug}.webp`)}`);
    } catch (error) {
      failed.push(slug);
      console.error(`failed ${slug}: ${(error as Error).message}`);
    }
  }
  if (failed.length > 0) process.exitCode = 1;
}

await main();
