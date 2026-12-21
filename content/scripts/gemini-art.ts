import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { type BrowserContext, chromium, type Page } from 'playwright-core';

import { toArtWebp } from '../src/art-image';
import { type ArtPrompts, buildPrompt } from '../src/art-prompts';
import {
  ART_DIR,
  type ArtArguments,
  artExists,
  loadPrompts,
  LOCAL_DIR,
  logPrompt,
  parseArguments,
} from './art-shared';

const PROFILE_DIR = join(LOCAL_DIR, 'gemini-profile');
const RAW_DIR = join(LOCAL_DIR, 'gemini-raw');

const GEMINI_URL = 'https://gemini.google.com/app';
const IMAGE_REQUEST_PREFIX = 'Generate an image: ';

// Gemini's page markup changes: when a step fails, adjust these selectors first.
const PROMPT_BOX = 'rich-textarea [contenteditable="true"], div[role="textbox"]';
const GENERATED_IMAGE =
  'generated-image img, single-image img, model-response img[src*="googleusercontent"]';
const UPLOAD_MENU_BUTTON = 'button[aria-label*="pload"], button[aria-label*="dd files"]';
const UPLOAD_FILES_ITEM =
  '[role="menuitem"]:has-text("Upload files"), button:has-text("Upload files")';
const DOWNLOAD_BUTTON = 'button[aria-label*="ownload"]';

const DEFAULT_ATTACH_URL = 'http://localhost:9222';
const SIGN_IN_WAIT_MS = 5 * 60_000;
const GENERATION_WAIT_MS = 3 * 60_000;

async function waitForSignIn(page: Page): Promise<void> {
  await page.goto(GEMINI_URL);
  const promptBox = page.locator(PROMPT_BOX).first();
  if (!(await promptBox.isVisible({ timeout: 8_000 }).catch(() => false))) {
    console.log('Sign in to Gemini in the opened window; continuing once the prompt box shows.');
    await promptBox.waitFor({ state: 'visible', timeout: SIGN_IN_WAIT_MS });
  }
}

async function attachReference(page: Page, referencePath: string): Promise<void> {
  await page.locator(UPLOAD_MENU_BUTTON).first().click();
  const chooserPromise = page.waitForEvent('filechooser', { timeout: 15_000 });
  await page.locator(UPLOAD_FILES_ITEM).first().click();
  await (await chooserPromise).setFiles(referencePath);
  await page.waitForTimeout(3_000);
}

async function submitPrompt(page: Page, prompt: string, referencePath: string | null) {
  await page.goto(GEMINI_URL);
  const promptBox = page.locator(PROMPT_BOX).first();
  if (referencePath) await attachReference(page, referencePath);
  await promptBox.click();
  await promptBox.fill(`${IMAGE_REQUEST_PREFIX}${prompt}`);
  await page.keyboard.press('Enter');
}

async function downloadGeneratedImage(page: Page): Promise<Buffer> {
  const image = page.locator(GENERATED_IMAGE).first();
  await image.waitFor({ state: 'visible', timeout: GENERATION_WAIT_MS });
  await image.hover();
  const downloadPromise = page.waitForEvent('download', { timeout: 60_000 });
  await page.locator(DOWNLOAD_BUTTON).first().click();
  const download = await downloadPromise;
  const rawPath = join(RAW_DIR, `${Date.now()}-${download.suggestedFilename()}`);
  await download.saveAs(rawPath);
  return readFileSync(rawPath);
}

async function makeArt(
  page: Page,
  prompts: ArtPrompts,
  slug: string,
  reference: string | null,
): Promise<void> {
  const prompt = buildPrompt(prompts, slug);
  await submitPrompt(page, prompt, reference ? join(ART_DIR, reference) : null);
  const raw = await downloadGeneratedImage(page);
  await writeFile(join(RAW_DIR, `${slug}-raw.png`), raw);
  await writeFile(join(ART_DIR, `${slug}.webp`), await toArtWebp(raw, { coverWatermark: true }));
  await logPrompt('gemini-web', slug, prompt, reference);
}

async function run(
  context: BrowserContext,
  prompts: ArtPrompts,
  args: ArtArguments,
  reference: string | null,
) {
  const page = await context.newPage();
  await waitForSignIn(page);
  const failed: string[] = [];
  for (const slug of args.slugs) {
    if (!args.force && artExists(slug)) {
      console.log(`skip ${slug} (already in art/, use --force to redo)`);
      continue;
    }
    try {
      await makeArt(page, prompts, slug, reference);
      console.log(`saved art/${slug}.webp`);
    } catch (error) {
      failed.push(slug);
      console.error(`failed ${slug}: ${(error as Error).message.split('\n')[0]}`);
      await page.screenshot({ path: join(LOCAL_DIR, `gemini-fail-${slug}.png`) });
    }
  }
  await page.close();
  if (failed.length > 0) {
    console.error(`failed: ${failed.join(', ')} (screenshots in .local/)`);
    process.exitCode = 1;
  }
}

function attachTarget(): string | null {
  const argument = process.argv.slice(2).find((arg) => arg.startsWith('--attach'));
  if (!argument) return null;
  return argument.split('=')[1] ?? DEFAULT_ATTACH_URL;
}

async function main(): Promise<void> {
  const prompts = loadPrompts();
  const args = parseArguments(prompts);
  const reference = args.noReference ? null : (args.reference ?? prompts.reference ?? null);
  if (reference && !existsSync(join(ART_DIR, reference))) {
    throw new Error(`Reference image not found: art/${reference}`);
  }

  await mkdir(RAW_DIR, { recursive: true });
  const attachUrl = attachTarget();
  if (attachUrl) {
    const browser = await chromium.connectOverCDP(attachUrl);
    const context = browser.contexts()[0];
    if (!context) throw new Error(`No browser window found at ${attachUrl}`);
    try {
      await run(context, prompts, args, reference);
    } finally {
      await browser.close();
    }
    return;
  }

  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    channel: 'chrome',
    headless: false,
    acceptDownloads: true,
  });
  try {
    await run(context, prompts, args, reference);
  } finally {
    await context.close();
  }
}

await main();
