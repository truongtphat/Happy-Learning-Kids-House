import { existsSync, readFileSync } from 'node:fs';
import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { type BrowserContext, chromium, type Page } from 'playwright-core';

import { toArtWebp } from '../src/art-image';
import { type ArtPrompts, buildPrompt, formatLogLine, selectSlugs } from '../src/art-prompts';

const CONTENT_DIR = join(import.meta.dirname, '..');
const ART_DIR = join(CONTENT_DIR, 'art');
const LOCAL_DIR = resolve(CONTENT_DIR, '..', '.local');
const PROFILE_DIR = join(LOCAL_DIR, 'gemini-profile');
const RAW_DIR = join(LOCAL_DIR, 'gemini-raw');
const PROMPT_LOG = join(ART_DIR, 'prompt-log.jsonl');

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

const SIGN_IN_WAIT_MS = 5 * 60_000;
const GENERATION_WAIT_MS = 3 * 60_000;

function loadPrompts(): ArtPrompts {
  return JSON.parse(readFileSync(join(ART_DIR, 'prompts.json'), 'utf8')) as ArtPrompts;
}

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
  await writeFile(join(ART_DIR, `${slug}.webp`), await toArtWebp(raw));
  await appendFile(
    PROMPT_LOG,
    formatLogLine({
      date: new Date().toISOString().slice(0, 10),
      slug,
      tool: 'gemini-web',
      prompt,
      reference,
      file: `${slug}.webp`,
    }),
  );
}

async function run(
  context: BrowserContext,
  slugs: string[],
  prompts: ArtPrompts,
  options: { force: boolean; reference: string | null },
) {
  const page = context.pages()[0] ?? (await context.newPage());
  await waitForSignIn(page);
  const failed: string[] = [];
  for (const slug of slugs) {
    if (!options.force && existsSync(join(ART_DIR, `${slug}.webp`))) {
      console.log(`skip ${slug} (already in art/, use --force to redo)`);
      continue;
    }
    try {
      await makeArt(page, prompts, slug, options.reference);
      console.log(`saved art/${slug}.webp`);
    } catch (error) {
      failed.push(slug);
      console.error(`failed ${slug}: ${(error as Error).message.split('\n')[0]}`);
      await page.screenshot({ path: join(LOCAL_DIR, `gemini-fail-${slug}.png`) });
    }
  }
  if (failed.length > 0) {
    console.error(`failed: ${failed.join(', ')} (screenshots in .local/)`);
    process.exitCode = 1;
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const prompts = loadPrompts();
  const referenceArg = args.find((arg) => arg.startsWith('--reference='))?.split('=')[1];
  const reference = args.includes('--no-reference')
    ? null
    : (referenceArg ?? prompts.reference ?? null);
  if (reference && !existsSync(join(ART_DIR, reference))) {
    throw new Error(`Reference image not found: art/${reference}`);
  }
  const slugs = selectSlugs(
    prompts,
    args.filter((arg) => !arg.startsWith('--')),
  );

  await mkdir(RAW_DIR, { recursive: true });
  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    channel: 'chrome',
    headless: false,
    acceptDownloads: true,
  });
  try {
    await run(context, slugs, prompts, { force, reference });
  } finally {
    await context.close();
  }
}

await main();
