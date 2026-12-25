import { expect, type Page, test } from '@playwright/test';

import { AUTHOR, REVIEWER, signIn } from '../../admin/e2e-stack/sign-in';
import { linkDevice, openPass, syncOnReturn } from './child-device';
import {
  fill,
  NEW_FORMAT_QUESTIONS,
  type NewQuestion,
  tapButton,
  type Text,
} from './new-questions';
import { MEDIA_ROOT, servePublishedPacks } from './published-packs';
import { signUpWithChild } from './sign-up';

// Follows docs/04-architecture/lesson-journey.md step by step.
const STUDIO = process.env.ADMIN_URL ?? 'http://localhost:5174';

type NewLesson = {
  title: Text;
  teaches: 'Vietnamese' | undefined;
  level: string;
  island: string;
  /** The language a child with an English app must see. */
  shown: 'en' | 'vi';
  questions: NewQuestion[];
  /** Before the first right answer; the record of the parent tells it. */
  wrongAnswer?: string;
};

const PRAISE: Text = { en: 'Well done.', vi: 'Giỏi lắm.' };
const RETRY: Text = { en: 'Look again.', vi: 'Nhìn lại nhé.' };

function newLessons(run: string): NewLesson[] {
  return [
    {
      title: { en: `My family ${run}`, vi: `Gia đình ${run}` },
      teaches: 'Vietnamese',
      level: 'Rhymes',
      island: '/island/language?path=vi',
      shown: 'vi',
      wrongAnswer: 'bố',
      questions: [
        {
          format: 'Single choice',
          prompt: { en: 'Which word means mother?', vi: 'Ai là mẹ?' },
          write: async (studio) => {
            await fill(studio, 'choices.0.label', { en: 'mother', vi: 'mẹ' });
            await fill(studio, 'choices.1.label', { en: 'father', vi: 'bố' });
          },
          answer: (child) => tapButton(child, 'mẹ'),
        },
      ],
    },
    {
      title: { en: `Big and small ${run}`, vi: `Lớn và bé ${run}` },
      teaches: undefined,
      level: 'Counting',
      island: '/island/math',
      shown: 'en',
      questions: NEW_FORMAT_QUESTIONS,
    },
  ];
}

test('a new lesson goes from the Studio to a child, who learns offline, and to the parent', async ({
  page: parent,
  browser,
  baseURL,
}, testInfo) => {
  test.setTimeout(300_000);
  parent.setDefaultTimeout(20_000);
  test.skip(!MEDIA_ROOT, 'Set Media__LocalRoot (written by the run-local start script).');
  const lessons = newLessons(`${testInfo.project.name} ${Date.now() % 100_000}`);
  const viewport = parent.viewportSize();
  // Playwright records only its own page by itself; the other three people are asked for.
  const seen = {
    viewport,
    recordVideo: { dir: testInfo.outputPath('people'), size: viewport ?? undefined },
  };

  const author = await (await browser.newContext({ baseURL: STUDIO, ...seen })).newPage();
  const reviewer = await (await browser.newContext({ baseURL: STUDIO, ...seen })).newPage();
  for (const page of [author, reviewer]) page.setDefaultTimeout(20_000);
  await signIn(author, AUTHOR);
  await signIn(reviewer, REVIEWER);

  for (const lesson of lessons) {
    await test.step(`1 to 3: "${lesson.title.en}" is created, written and sent`, async () => {
      await createDraft(author, lesson);
      await writeAndSend(author, lesson);
    });
    await test.step(`4: a second person publishes it`, () => publish(reviewer, lesson));
  }
  await author.context().close();
  await reviewer.context().close();

  await servePublishedPacks(parent);
  const password = await signUpWithChild(parent);
  await openPass(parent, password);
  const child = await linkDevice(parent, browser, baseURL, seen);
  child.setDefaultTimeout(20_000);
  const network = await servePublishedPacks(child);

  for (const lesson of lessons) {
    const onIsland = child.getByRole('button', { name: new RegExp(lesson.title.en) });
    const question = child.getByRole('heading', { level: 1 });

    const firstQuestion = lesson.questions[0]!.prompt[lesson.shown];

    await test.step(`5 and 6: "${lesson.title.en}" appears on its island and opens`, async () => {
      await child.goto(lesson.island);
      await onIsland.click();
      await expect(question).toHaveText(firstQuestion);
      await child.getByRole('button', { name: 'Back', exact: true }).click();
      await child.getByRole('button', { name: 'Leave', exact: true }).click();
      await expect(onIsland).toBeVisible();
    });

    await test.step('7 and 8: the child learns without a network and gets stars', async () => {
      network.online = false;
      await child.context().setOffline(true);
      await onIsland.click();
      for (const { prompt, answer } of lesson.questions) {
        await expect(question).toHaveText(prompt[lesson.shown]);
        await expect(question).toHaveAttribute('lang', lesson.shown);
        if (lesson.wrongAnswer) {
          await tapButton(child, lesson.wrongAnswer);
          await tapButton(child, 'Check');
          await expect(child.getByRole('status').getByText(RETRY[lesson.shown])).toBeVisible();
        }
        await answer(child);
        await tapButton(child, 'Check');
        await expect(child.getByRole('status').getByText(PRAISE[lesson.shown])).toBeVisible();
        await tapButton(child, 'Next');
      }
      await expect(child.getByRole('heading', { name: 'You did it!' })).toBeVisible();
      await child.getByRole('button', { name: 'Back to the island' }).click();
      await expect(onIsland).toHaveAccessibleName(/[1-3] stars?/);
    });

    await test.step('9: it is sent when the network is back', async () => {
      network.online = true;
      await child.context().setOffline(false);
      await syncOnReturn(child);
    });
  }

  await test.step('10: the parent sees both lessons', async () => {
    await parent.getByRole('tab', { name: 'Progress' }).click();
    for (const { title, questions, wrongAnswer } of lessons) {
      const row = parent.getByRole('listitem').filter({ hasText: title.en });
      const firstTry = wrongAnswer ? 0 : questions.length;
      await expect(row).toContainText(`${firstTry} of ${questions.length} right the first time`);
      await expect(row).toContainText('1 min');
    }
  });
  await child.context().close();
});

async function createDraft(page: Page, lesson: NewLesson): Promise<void> {
  await page.getByRole('link', { name: 'Lessons' }).first().click();
  await page.getByRole('link', { name: 'New lesson' }).click();
  await page.getByLabel('Title (English)').fill(lesson.title.en);
  await page.getByLabel('Title (Vietnamese)').fill(lesson.title.vi);
  if (lesson.teaches) {
    await page.getByRole('radio', { name: 'A language' }).check();
    await page.getByRole('radio', { name: lesson.teaches }).check();
  } else {
    await page.getByRole('radio', { name: 'A subject, such as Math' }).check();
  }
  await page.getByLabel('Level').selectOption({ label: lesson.level });
  await page.getByRole('button', { name: 'Create the draft' }).click();
  await expect(page.getByRole('heading', { name: lesson.title.en })).toBeVisible();
}

async function writeAndSend(page: Page, lesson: NewLesson): Promise<void> {
  await fill(page, 'objective', lesson.title);
  await expect(page.getByText(/Choose at least one learning goal/)).toBeVisible();
  await page.getByLabel('Add a learning goal').selectOption({ index: 1 });
  for (const { format, prompt, write } of lesson.questions) {
    await page.getByRole('button', { name: 'Add question' }).click();
    await page.getByRole('dialog').getByRole('button', { name: format }).click();
    await fill(page, 'prompt', prompt);
    await page.locator('details summary').first().click();
    await fill(page, 'feedback.correct', PRAISE);
    await fill(page, 'feedback.retry', RETRY);
    await write(page);
  }

  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('Ready for review')).toBeVisible();
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.getByText('In review')).toBeVisible();
}

async function publish(page: Page, lesson: NewLesson): Promise<void> {
  await page.goto('/lessons');
  await page.getByLabel('Find a lesson').fill(lesson.title.en);
  await page.getByRole('link', { name: `Review: ${lesson.title.en}` }).click();
  await page.getByRole('button', { name: 'Approve and publish' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Approve and publish' }).click();
  await expect(page.getByRole('status').getByText('Published', { exact: true })).toBeVisible();
}
