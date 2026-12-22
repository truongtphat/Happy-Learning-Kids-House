import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { type BrowserContext, chromium, type Page } from 'playwright-core';

import { toArtWebp } from '../src/art-image';
import { type ArtPrompts, buildImageRequest, buildPrompt } from '../src/art-prompts';
import { attachEndpoint } from '../src/gemini-attach';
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

const GEMINI_URL = 'https://gemini.google.com/app?hl=en';

// Gemini's page markup changes: when a step fails, adjust these selectors first.
const PROMPT_BOX = 'rich-textarea [contenteditable="true"], div[role="textbox"]';
const GENERATED_IMAGE =
  'generated-image img, single-image img, model-response img[src*="googleusercontent"]';
const UPLOAD_MENU_BUTTON = 'button[aria-label*="pload"], button[aria-label*="dd files"]';
const UPLOAD_FILES_ITEM =
  '[role="menuitem"]:has-text("Upload files"), button:has-text("Upload files")';
const SIGN_IN_CONTROL = 'a:has-text("Sign in"), button:has-text("Sign in")';

const PAGE_SETTLE_MS = 3_000;
const ATTACH_APPROVAL_WAIT_MS = 2 * 60_000;
// maxPageAttachTime is missing from Playwright's types; without it one stuck tab blocks attaching.
const ATTACH_OPTIONS = {
  isLocal: true,
  noDefaults: true,
  timeout: ATTACH_APPROVAL_WAIT_MS,
  maxPageAttachTime: 10_000,
};
const SIGN_IN_WAIT_MS = 5 * 60_000;
const GENERATION_WAIT_MS = 3 * 60_000;

// Guests get a prompt box too, but cannot upload files or make images.
async function isSignedIn(page: Page): Promise<boolean> {
  const hasPromptBox = await page.locator(PROMPT_BOX).first().isVisible();
  const signInControls = await page.locator(SIGN_IN_CONTROL).filter({ visible: true }).count();
  return hasPromptBox && signInControls === 0;
}

async function waitForSignIn(page: Page): Promise<void> {
  await page.goto(GEMINI_URL);
  await page.waitForTimeout(PAGE_SETTLE_MS);
  if (await isSignedIn(page)) return;
  console.log('Sign in to Gemini in the opened tab; continuing once you are signed in.');
  const deadline = Date.now() + SIGN_IN_WAIT_MS;
  while (Date.now() < deadline) {
    await page.waitForTimeout(PAGE_SETTLE_MS);
    if (await isSignedIn(page)) return;
  }
  throw new Error('Not signed in to Gemini in time');
}

async function attachReference(page: Page, referencePath: string): Promise<void> {
  await page.locator(UPLOAD_MENU_BUTTON).filter({ visible: true }).first().click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser', { timeout: 15_000 }),
    page.locator(UPLOAD_FILES_ITEM).filter({ visible: true }).first().click({ timeout: 15_000 }),
  ]);
  await chooser.setFiles(referencePath);
  await page.waitForTimeout(3_000);
}

async function submitPrompt(page: Page, prompt: string, referencePath: string | null) {
  await page.goto(GEMINI_URL);
  const promptBox = page.locator(PROMPT_BOX).first();
  await promptBox.waitFor({ state: 'visible' });
  await page.waitForTimeout(PAGE_SETTLE_MS);
  if ((await page.locator(GENERATED_IMAGE).count()) > 0) {
    throw new Error('The new chat already shows a picture, so the result could be an old one');
  }
  if (referencePath) await attachReference(page, referencePath);
  await promptBox.click();
  await promptBox.fill(buildImageRequest(prompt, referencePath !== null));
  await page.keyboard.press('Enter');
}

// Read from the page: a download would need control over the whole browser's download settings.
async function readGeneratedImage(page: Page): Promise<Buffer> {
  const image = page.locator(GENERATED_IMAGE).filter({ visible: true }).first();
  await image.waitFor({ state: 'visible', timeout: GENERATION_WAIT_MS });
  const source = await image.evaluate(async (element) => {
    const loaded = element as HTMLImageElement;
    await loaded.decode();
    return loaded.currentSrc || loaded.src;
  });
  if (!source.startsWith('blob:') && !source.startsWith('data:')) {
    const response = await page.context().request.get(source);
    if (!response.ok()) throw new Error(`Image request failed: ${response.status()}`);
    return response.body();
  }
  // Gemini revokes the blob URL after display, so copy the pixels instead of fetching it.
  const base64 = await image.evaluate((element) => {
    const shown = element as HTMLImageElement;
    const canvas = document.createElement('canvas');
    canvas.width = shown.naturalWidth;
    canvas.height = shown.naturalHeight;
    canvas.getContext('2d')?.drawImage(shown, 0, 0);
    return canvas.toDataURL('image/png').split(',')[1] ?? '';
  });
  return Buffer.from(base64, 'base64');
}

async function makeArt(
  page: Page,
  prompts: ArtPrompts,
  slug: string,
  reference: string | null,
  outDir: string | undefined,
): Promise<void> {
  const prompt = buildPrompt(prompts, slug);
  await submitPrompt(page, prompt, reference ? join(ART_DIR, reference) : null);
  const raw = await readGeneratedImage(page);
  console.log(`read ${slug} from ${page.url()}`);
  await writeFile(join(RAW_DIR, `${slug}-raw.png`), raw);
  await writeFile(
    join(outDir ?? ART_DIR, `${slug}.webp`),
    await toArtWebp(raw, { coverWatermark: true }),
  );
  if (!outDir) await logPrompt('gemini-web', slug, prompt, reference);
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
    if (!args.force && artExists(slug, args.outDir)) {
      console.log(`skip ${slug} (already exists, use --force to redo)`);
      continue;
    }
    try {
      await makeArt(page, prompts, slug, reference, args.outDir);
      console.log(`saved ${join(args.outDir ?? ART_DIR, `${slug}.webp`)}`);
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

async function main(): Promise<void> {
  const prompts = loadPrompts();
  const args = parseArguments(prompts);
  const reference = args.noReference ? null : (args.reference ?? prompts.reference ?? null);
  if (reference && !existsSync(join(ART_DIR, reference))) {
    throw new Error(`Reference image not found: art/${reference}`);
  }

  await mkdir(RAW_DIR, { recursive: true });
  if (args.outDir) await mkdir(args.outDir, { recursive: true });
  const attachUrl = attachEndpoint(process.argv.slice(2));
  if (attachUrl) {
    const browser = await chromium.connectOverCDP(attachUrl, ATTACH_OPTIONS);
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
  });
  try {
    await run(context, prompts, args, reference);
  } finally {
    await context.close();
  }
}

await main();
