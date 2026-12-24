import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { lessonPackSchemaFor } from '../lesson-pack';
import { buildLessonPack } from '../testing/build-lesson-pack';
import { type Activity, ACTIVITY_FORMATS } from '.';
import {
  type ActivityAuthoring,
  labelsOf,
  newChoices,
  newQuestion,
  SAMPLE_FEEDBACK,
  SPOKEN_PROMPT,
} from './authoring-contract';
import { activityBaseShape } from './base';
import { choiceSchema } from './choice';
import { defineFormat } from './contract';

// A format the project does not have. It must work without a change anywhere else.
const oddOneOutSchema = z.object({
  ...activityBaseShape,
  type: z.literal('odd-one-out'),
  choices: z.array(choiceSchema).min(3),
  oddId: z.string(),
});
type OddOneOut = z.infer<typeof oddOneOutSchema>;

const oddOneOutFormat = defineFormat({
  schema: oddOneOutSchema,
  findProblems: ({ choices, oddId }, report) => {
    if (!choices.some(({ id }) => id === oddId)) report(['oddId'], 'must be one of the choices');
  },
  answer: {
    emptyAnswer: () => null as string | null,
    isComplete: (_activity, answer) => answer !== null,
    isCorrect: ({ oddId }, answer) => answer === oddId,
  },
});

const oddOneOutAuthoring: ActivityAuthoring<OddOneOut> = {
  type: 'odd-one-out',
  create: (id) => ({
    ...newQuestion(id),
    type: 'odd-one-out',
    choices: [...newChoices(), { id: 'c3', label: '3' }],
    oddId: 'c1',
  }),
  texts: ({ choices }) => labelsOf(choices, 'choices', 'choice'),
  items: ({ choices }) => choices,
  mapItems: (activity, map) => ({ ...activity, choices: activity.choices.map(map) }),
  spoken: [SPOKEN_PROMPT],
  sample: {
    id: 'o1',
    type: 'odd-one-out',
    prompt: { en: 'Which one does not belong?', vi: 'Cái nào khác nhóm?' },
    choices: [
      { id: 'c1', label: 'cat', symbol: '🐱' },
      { id: 'c2', label: 'dog', symbol: '🐶' },
      { id: 'c3', label: 'car', symbol: '🚗' },
    ],
    oddId: 'c3',
    feedback: SAMPLE_FEEDBACK,
  },
};

const lessonSchema = lessonPackSchemaFor<Activity | OddOneOut>([
  ...ACTIVITY_FORMATS,
  oddOneOutFormat,
]);
const lessonWith = (activity: OddOneOut) => ({ ...buildLessonPack(), activities: [activity] });

describe('a format defined only here', () => {
  const { sample } = oddOneOutAuthoring;

  it('is checked together with the other formats', () => {
    const lesson = buildLessonPack();
    const mixed = { ...lesson, activities: [...lesson.activities, sample] };
    expect(lessonSchema.safeParse(mixed)).toMatchObject({ success: true, data: mixed });
  });

  it('has its own rules checked', () => {
    const result = lessonSchema.safeParse(lessonWith({ ...sample, oddId: 'c9' }));
    expect(result.error?.issues).toMatchObject([
      { path: ['activities', 0, 'oddId'], message: 'must be one of the choices' },
    ]);
  });

  it('starts valid in the Studio, with its texts to fill in', () => {
    const created = oddOneOutAuthoring.create('a1');
    expect(lessonSchema.safeParse(lessonWith(created)).success).toBe(true);
    expect(oddOneOutAuthoring.texts(created).map(({ field }) => field)).toEqual([
      'choices.0.label',
      'choices.1.label',
      'choices.2.label',
    ]);
  });

  it('gives its pictures and takes new ones', () => {
    const withArt = oddOneOutAuthoring.mapItems(sample, (item) => ({ ...item, image: 'x.webp' }));
    expect(oddOneOutAuthoring.items(withArt).map(({ image }) => image)).toEqual(
      Array(3).fill('x.webp'),
    );
  });

  it('knows a right answer', () => {
    const { isComplete, isCorrect } = oddOneOutFormat.answer;
    expect(isComplete(sample, null)).toBe(false);
    expect(isCorrect(sample, 'c3', 'en')).toBe(true);
    expect(isCorrect(sample, 'c1', 'en')).toBe(false);
  });
});
