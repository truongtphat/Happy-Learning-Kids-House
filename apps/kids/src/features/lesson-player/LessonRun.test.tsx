import 'fake-indexeddb/auto';

import type { LessonPack } from '@dreamylearn/lesson-schema';
import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../../shared/i18n/i18n';
import { countMetric } from '../metrics';
import { recordEvent } from '../progress';
import { completeLesson } from '../rewards';
import { isTimeUpNow } from '../time-limit';
import { LessonRun } from './LessonRun';

vi.mock('../progress', () => ({
  getAllLessonProgress: vi.fn(async () => []),
  recordEvent: vi.fn(async () => ({})),
}));

vi.mock('../rewards', async (original) => ({
  ...(await original<typeof import('../rewards')>()),
  completeLesson: vi.fn(async () => []),
}));

vi.mock('../metrics', () => ({ countMetric: vi.fn() }));

vi.mock('../time-limit', () => ({ isTimeUpNow: vi.fn(async () => false) }));

const pack = buildLessonPack({
  lessonId: 'lang-letters-01',
  activities: [SAMPLE_ACTIVITIES['tap-choice']],
});
const lessonRef = { lessonId: 'lang-letters-01', version: 1, title: pack.objective };

function renderRun(persistProgress?: boolean, lessonPack = pack) {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: (
          <LessonRun
            lessonRef={lessonRef}
            pack={lessonPack}
            onExit={() => undefined}
            persistProgress={persistProgress}
          />
        ),
      },
      { path: '/time-up', element: <p>time up</p> },
    ],
    { initialEntries: ['/'] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

async function answerAndCheck() {
  await screen.findByRole('heading', { name: 'Which one is B?' });
  await userEvent.click(screen.getByRole('button', { name: 'B' }));
  await userEvent.click(screen.getByRole('button', { name: 'Check' }));
}

describe('LessonRun progress recording', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('not found', { status: 404 })),
    );
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('records start and answers by default', async () => {
    renderRun();
    await answerAndCheck();
    expect(recordEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'started' }));
    expect(recordEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'answered' }));
  });

  it('sends the time of right and wrong answers and of the end', async () => {
    const realNow = performance.now.bind(performance);
    let later = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => realNow() + later);
    renderRun();
    await screen.findByRole('heading', { name: 'Which one is B?' });
    later += 100_000;
    const wrong = screen.getAllByRole('button').find((each) => /^[AC-Z]$/.test(each.textContent));
    await userEvent.click(wrong!);
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    later += 40_000;
    await answerAndCheck();
    const answers = vi.mocked(recordEvent).mock.calls.filter(([{ type }]) => type === 'answered');
    // The test itself takes a few seconds, too.
    const tens = answers.map(([{ payload }]) => Math.floor(Number(payload.seconds) / 10) * 10);
    expect(tens).toEqual([100, 40]);
    expect(answers.map(([{ payload }]) => payload.correct)).toEqual([false, true]);
    clock.mockRestore();
  });

  it('writes no progress when persistProgress is false', async () => {
    renderRun(false);
    await answerAndCheck();
    expect(recordEvent).not.toHaveBeenCalled();
    expect(completeLesson).not.toHaveBeenCalled();
    expect(countMetric).not.toHaveBeenCalled();
  });

  it('counts the start, wrong answers and the completion', async () => {
    renderRun();
    await screen.findByRole('heading', { name: 'Which one is B?' });
    const wrongChoice = screen
      .getAllByRole('button')
      .find((button) => /^[AC-Z]$/.test(button.textContent?.trim() ?? ''));
    await userEvent.click(wrongChoice!);
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await answerAndCheck();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await vi.waitFor(() =>
      expect(vi.mocked(countMetric).mock.calls.map(([metric]) => metric)).toEqual([
        { name: 'lesson_start' },
        { name: 'activity_retry', bucket: 'tap-choice' },
        { name: 'lesson_complete' },
      ]),
    );
  });

  it('shows the new sticker at the end of the lesson', async () => {
    vi.mocked(completeLesson).mockResolvedValueOnce(['first-lesson']);
    renderRun();
    await answerAndCheck();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('New sticker!')).toBeInTheDocument();
  });

  it('ends without a sticker when saving fails', async () => {
    vi.mocked(completeLesson).mockRejectedValueOnce(new Error('no storage'));
    renderRun();
    await answerAndCheck();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('heading', { name: 'You did it!' })).toBeInTheDocument();
    expect(screen.queryByText('New sticker!')).not.toBeInTheDocument();
  });

  it('gives no sticker in a sample lesson', async () => {
    renderRun(false);
    await answerAndCheck();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('heading', { name: 'You did it!' })).toBeInTheDocument();
    expect(completeLesson).not.toHaveBeenCalled();
  });

  it('goesToTimeUpScreenOnNextWhenTimeIsUp', async () => {
    vi.mocked(isTimeUpNow).mockResolvedValue(true);
    const twoActivityPack = buildLessonPack({
      lessonId: 'lang-letters-01',
      activities: [
        SAMPLE_ACTIVITIES['tap-choice'],
        { ...SAMPLE_ACTIVITIES['tap-choice'], id: 't2' },
      ],
    });
    const router = renderRun(true, twoActivityPack);
    await answerAndCheck();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/time-up'));
  });

  it('finishesTheLessonEvenWhenTimeIsUp', async () => {
    vi.mocked(isTimeUpNow).mockResolvedValue(true);
    renderRun(true);
    await answerAndCheck();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await vi.waitFor(() => expect(completeLesson).toHaveBeenCalled());
  });
});

describe('LessonRun with own words', () => {
  const SECRET = 'my dog Rex lives at number 9';
  const ownWordsPack = buildLessonPack({
    activities: [
      {
        ...SAMPLE_ACTIVITIES['short-answer'],
        accepted: undefined,
        sample: { en: 'I like to swim.' },
      },
      SAMPLE_ACTIVITIES['tap-choice'],
    ],
  });

  beforeEach(() => {
    vi.mocked(isTimeUpNow).mockResolvedValue(false);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('not found', { status: 404 })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('keeps the text on the screen only, and does not count it', async () => {
    const logs = (['log', 'info', 'warn', 'error'] as const).map((level) =>
      vi.spyOn(console, level),
    );
    const saved = vi.spyOn(Storage.prototype, 'setItem');
    const stored = [
      vi.spyOn(IDBObjectStore.prototype, 'put'),
      vi.spyOn(IDBObjectStore.prototype, 'add'),
    ];
    const router = renderRun(true, ownWordsPack);
    await userEvent.type(await screen.findByRole('textbox'), SECRET);
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByRole('status')).toHaveTextContent('Thank you for telling me!');
    expect(screen.getByText('I like to swim.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await answerAndCheck();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await vi.waitFor(() => expect(completeLesson).toHaveBeenCalled());

    const answered = vi.mocked(recordEvent).mock.calls.filter(([{ type }]) => type === 'answered');
    expect(answered.map(([event]) => event.activityId)).toEqual(['t1']);
    expect(completeLesson).toHaveBeenCalledWith(expect.objectContaining({ stars: 3 }));
    const everything = [recordEvent, countMetric, completeLesson, fetch].map(
      (each) => vi.mocked(each).mock.calls,
    );
    const written = [saved, ...stored, ...logs].map((each) => each.mock.calls);
    const text = JSON.stringify([everything, written, router.state.location]);
    expect(text).not.toContain('Rex');
    expect(document.body).not.toHaveTextContent('Rex');
  });

  it('checks a typed answer once, however often Enter is pressed', async () => {
    renderRun(true, buildLessonPack({ activities: [SAMPLE_ACTIVITIES['short-answer']] }));
    const field = await screen.findByRole('textbox');
    await userEvent.type(field, '{Enter}');
    expect(recordEvent).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'answered' }));
    await userEvent.type(field, 'cow{Enter}{Enter}');
    const answered = vi.mocked(recordEvent).mock.calls.filter(([{ type }]) => type === 'answered');
    expect(answered.map(([event]) => event.payload)).toEqual([
      { correct: false, attempt: 1, seconds: 0 },
    ]);
  });
});

describe('LessonRun language', () => {
  const HINT = { en: 'Look for two bumps', vi: 'Tìm chữ có hai bụng' };
  const SOUND = { en: { 'voice-emma-gb': 'en.webm' }, vi: { 'voice-vi-hoai': 'vi.webm' } };
  const LESSONS: Record<'English' | 'Tiếng Việt' | 'Math', Partial<LessonPack>> = {
    English: { island: 'language' },
    'Tiếng Việt': { island: 'language', contentLanguage: 'vi' },
    Math: { island: 'math' },
  };
  const TEXTS = {
    en: { question: 'Which one is B?', retry: 'Try again', praise: 'Great job!' },
    vi: { question: 'Đâu là chữ B?', retry: 'Thử lại nhé', praise: 'Giỏi lắm!' },
  };
  const BUTTONS = {
    en: { check: 'Check', next: 'Next', hint: 'Hint' },
    vi: { check: 'Kiểm tra', next: 'Tiếp theo', hint: 'Gợi ý' },
  };
  const played: string[] = [];

  beforeEach(() => {
    played.length = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('not found', { status: 404 })),
    );
    vi.stubGlobal(
      'Audio',
      class {
        src = '';
        pause() {}
        async play() {
          played.push(this.src.split('/').at(-1)!);
        }
      },
    );
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it.each([
    ['English', 'en', 'en'],
    ['English', 'vi', 'en'],
    ['Tiếng Việt', 'en', 'vi'],
    ['Tiếng Việt', 'vi', 'vi'],
    ['Math', 'en', 'en'],
    ['Math', 'vi', 'vi'],
  ] as const)('%s lesson, child uses %s: all in %s', async (lesson, child, expected) => {
    await i18n.changeLanguage(child);
    const texts = TEXTS[expected];
    const buttons = BUTTONS[child];
    renderRun(
      false,
      buildLessonPack({
        ...LESSONS[lesson],
        activities: [{ ...SAMPLE_ACTIVITIES['tap-choice'], hint: HINT, promptAudio: SOUND }],
      }),
    );

    const question = await screen.findByRole('heading', { name: texts.question });
    expect(question).toHaveAttribute('lang', expected);
    expect(played).toEqual([`${expected}.webm`]);

    for (let wrong = 0; wrong < 2; wrong++) {
      await userEvent.click(screen.getByRole('button', { name: 'A' }));
      await userEvent.click(screen.getByRole('button', { name: buttons.check }));
      expect(within(screen.getByRole('status')).getByText(texts.retry)).toHaveAttribute(
        'lang',
        expected,
      );
      if (wrong === 0) await userEvent.click(screen.getByRole('button', { name: 'C' }));
    }
    expect(within(screen.getByRole('status')).getByText(HINT[expected])).toHaveAttribute(
      'lang',
      expected,
    );
    expect(screen.getByRole('status')).toHaveTextContent(`${buttons.hint}: ${HINT[expected]}`);

    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    await userEvent.click(screen.getByRole('button', { name: buttons.check }));
    expect(within(screen.getByRole('status')).getByText(texts.praise)).toHaveAttribute(
      'lang',
      expected,
    );
    expect(screen.getByRole('button', { name: buttons.next })).toBeVisible();
  });
});
