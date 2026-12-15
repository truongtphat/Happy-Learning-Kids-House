import { z } from 'zod';

import type { Choice } from './activities/choice';
import { listenAndPickSchema } from './activities/listen-and-pick';
import { tapChoiceSchema } from './activities/tap-choice';
import { curriculumTagSchema } from './curriculum';
import { localizedTextSchema } from './localized-text';

export const activitySchema = z.discriminatedUnion('type', [listenAndPickSchema, tapChoiceSchema]);

export const lessonPackSchema = z
  .object({
    schemaVersion: z.literal(1),
    lessonId: z.string().min(1),
    island: z.enum(['language', 'math', 'science', 'logic', 'stories']),
    level: z.number().int().min(1),
    objective: localizedTextSchema,
    estimatedMinutes: z.number().int().min(1).max(15),
    curriculum: z.array(curriculumTagSchema),
    activities: z.array(activitySchema).min(1),
    rewards: z.object({
      stars: z.number().int().min(1).max(3),
      xp: z.number().int().min(0),
    }),
  })
  .superRefine((pack, ctx) => {
    const seenActivityIds = new Set<string>();

    pack.activities.forEach((activity, activityIndex) => {
      if (seenActivityIds.has(activity.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['activities', activityIndex, 'id'],
          message: 'duplicate activity id',
        });
      }
      seenActivityIds.add(activity.id);

      checkSingleCorrectChoice(activity.choices, activityIndex, ctx);
      checkUniqueChoiceIds(activity.choices, activityIndex, ctx);
    });
  });

export type LessonPack = z.infer<typeof lessonPackSchema>;

function checkSingleCorrectChoice(
  choices: Choice[],
  activityIndex: number,
  ctx: z.RefinementCtx,
): void {
  const correctCount = choices.filter((choice) => choice.correct === true).length;
  if (correctCount !== 1) {
    ctx.addIssue({
      code: 'custom',
      path: ['activities', activityIndex, 'choices'],
      message: 'must have exactly one correct choice',
    });
  }
}

function checkUniqueChoiceIds(
  choices: Choice[],
  activityIndex: number,
  ctx: z.RefinementCtx,
): void {
  const seenChoiceIds = new Set<string>();
  choices.forEach((choice, choiceIndex) => {
    if (seenChoiceIds.has(choice.id)) {
      ctx.addIssue({
        code: 'custom',
        path: ['activities', activityIndex, 'choices', choiceIndex, 'id'],
        message: 'duplicate choice id',
      });
    }
    seenChoiceIds.add(choice.id);
  });
}
