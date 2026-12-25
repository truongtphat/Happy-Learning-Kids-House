import '../../../shared/i18n/i18n';

import { buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { getVersion, type LessonVersion } from '../lessons-api';
import { ReviewDetails } from './ReviewDetails';

vi.mock('../lessons-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lessons-api')>()),
  getVersion: vi.fn(),
}));

vi.mock('../../media/MediaPicture', () => ({ MediaPicture: () => null }));

const lesson = buildLessonPack();
const version = (number: number, content: unknown) =>
  ({ version: number, publishedVersion: 1, content, pictures: [] }) as unknown as LessonVersion;

it('lists all texts with right answers, and what is different for children', async () => {
  const before = { ...lesson, objective: { en: 'Old goal', vi: 'Mục tiêu cũ' } };
  vi.mocked(getVersion).mockResolvedValue({ ok: true, data: version(1, before) });
  render(<ReviewDetails lessonId="l1" version={version(2, lesson)} content={lesson} />);

  const texts = screen.getByText('All texts and right answers').closest('details')!;
  expect(within(texts).getAllByText('Right answer:')).toHaveLength(lesson.activities.length);
  expect(
    within(texts).getAllByText(lesson.activities[0]!.feedback.retry.en)[0],
  ).toBeInTheDocument();
  expect(await screen.findByText('Old goal')).toBeInTheDocument();
  expect(getVersion).toHaveBeenCalledWith('l1', 1);
});

it('names the subject of a goal in words', () => {
  const goals = lesson.curriculum.map((goal) => ({ ...goal, subject: 'math' }));
  const content = { ...lesson, curriculum: goals };
  render(
    <ReviewDetails
      lessonId="l1"
      version={{ ...version(1, content), publishedVersion: null }}
      content={content}
    />,
  );
  expect(screen.getByText('Subject of the goal 1')).toBeInTheDocument();
});

it('has nothing to compare for a new lesson', () => {
  const first = { ...version(1, lesson), publishedVersion: null };
  render(<ReviewDetails lessonId="l1" version={first} content={lesson} />);
  expect(screen.queryByText(/What changed/)).not.toBeInTheDocument();
});

it('tells where an uploaded picture comes from', () => {
  const upload = { file: 'a.webp', mediaId: 'm1', source: 'Own work', drawnWith: 'Gemini' };
  const reviewed = { ...version(1, lesson), publishedVersion: null, pictures: [upload] };
  render(<ReviewDetails lessonId="l1" version={reviewed} content={lesson} />);
  expect(screen.getByText('Source: Own work')).toBeInTheDocument();
});
