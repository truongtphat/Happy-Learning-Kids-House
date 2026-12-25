import { expect, it } from 'vitest';

import { lessonChanges } from './lesson-diff';

const question = (id: string, en = `Question ${id}`, vi = `Câu ${id}`) => ({
  id,
  prompt: { en, vi },
  choices: [{ label: '1', correct: true }, { label: '2' }],
});
const lesson = (...activities: ReturnType<typeof question>[]) => ({
  objective: { en: 'Count', vi: 'Đếm' },
  activities,
});

it('finds nothing in two equal lessons', () => {
  expect(lessonChanges(lesson(question('a')), lesson(question('a')))).toEqual({
    lesson: [],
    activities: [],
  });
});

it('names added and removed activities, and does not call their neighbours moved', () => {
  const before = lesson(question('a'), question('b'), question('c'));
  const after = lesson(question('new'), question('a'), question('c'));

  expect(lessonChanges(before, after).activities).toEqual([
    { id: 'new', number: 1, kind: 'added', changes: [] },
    { id: 'b', number: 2, kind: 'removed', changes: [] },
  ]);
});

it('shows a change that is only in Vietnamese', () => {
  const after = lesson(question('a', 'Question a', 'Khác'));

  expect(lessonChanges(lesson(question('a')), after).activities).toEqual([
    {
      id: 'a',
      number: 1,
      kind: 'changed',
      changes: [{ path: 'prompt.vi', before: 'Câu a', after: 'Khác' }],
    },
  ]);
});

it('shows another right answer, and changes of the lesson itself', () => {
  const after = {
    ...lesson({ ...question('a'), choices: [{ label: '1' }, { label: '2', correct: true }] }),
    objective: { en: 'Count more', vi: 'Đếm' },
  } as unknown as ReturnType<typeof lesson>;
  const changes = lessonChanges(lesson(question('a')), after);

  expect(changes.lesson).toEqual([{ path: 'objective.en', before: 'Count', after: 'Count more' }]);
  expect(changes.activities[0]?.changes).toEqual([
    { path: 'choices.1.correct', before: undefined, after: 'true' },
    { path: 'choices.0.correct', before: 'true', after: undefined },
  ]);
});

it('notices a new order', () => {
  const before = lesson(question('a'), question('b'));

  expect(
    lessonChanges(before, lesson(question('b'), question('a'))).activities.map(({ kind }) => kind),
  ).toEqual(['moved', 'moved']);
});
