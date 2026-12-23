import { z } from 'zod';

import type { Choice } from './activities/choice';
import { type CountObjectsActivity, countObjectsSchema } from './activities/count-objects';
import { dragMatchSchema } from './activities/drag-match';
import { listenAndPickSchema } from './activities/listen-and-pick';
import { sequenceSchema } from './activities/sequence';
import { tapChoiceSchema } from './activities/tap-choice';
import { contentLanguageSchema } from './content-language';
import { curriculumTagSchema } from './curriculum';
import { localizedTextSchema } from './localized-text';
import { lessonIdSchema } from './reserved-ids';

export const activitySchema = z.discriminatedUnion('type', [
  listenAndPickSchema,
  tapChoiceSchema,
  dragMatchSchema,
  countObjectsSchema,
  sequenceSchema,
]);

export type Activity = z.infer<typeof activitySchema>;
export type ActivityType = Activity['type'];

export const islandIdSchema = z.enum(['language', 'math', 'science', 'logic', 'stories']);
export type IslandId = z.infer<typeof islandIdSchema>;

export const lessonPackSchema = z
  .object({
    schemaVersion: z.literal(1),
    lessonId: lessonIdSchema,
    island: islandIdSchema,
    level: z.number().int().min(1),
    contentLanguage: contentLanguageSchema.optional(),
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

      checkActivity(activity, activityIndex, ctx);
    });
  });

export type LessonPack = z.infer<typeof lessonPackSchema>;

function checkActivity(activity: Activity, activityIndex: number, ctx: z.RefinementCtx): void {
  switch (activity.type) {
    case 'listen-and-pick':
    case 'tap-choice':
      checkSingleCorrectChoice(activity.choices, activityIndex, ctx);
      checkUniqueIds(
        activity.choices,
        ['activities', activityIndex, 'choices'],
        'duplicate choice id',
        ctx,
      );
      return;
    case 'drag-match':
      checkUniqueIds(
        activity.pairs,
        ['activities', activityIndex, 'pairs'],
        'duplicate pair id',
        ctx,
      );
      return;
    case 'sequence':
      checkUniqueIds(
        activity.items,
        ['activities', activityIndex, 'items'],
        'duplicate item id',
        ctx,
      );
      return;
    case 'count-objects':
      checkCountChoices(activity, activityIndex, ctx);
      return;
  }
}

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

function checkUniqueIds(
  list: { id: string }[],
  basePath: (string | number)[],
  message: string,
  ctx: z.RefinementCtx,
): void {
  const seenIds = new Set<string>();
  list.forEach((entry, entryIndex) => {
    if (seenIds.has(entry.id)) {
      ctx.addIssue({
        code: 'custom',
        path: [...basePath, entryIndex, 'id'],
        message,
      });
    }
    seenIds.add(entry.id);
  });
}

function checkCountChoices(
  activity: CountObjectsActivity,
  activityIndex: number,
  ctx: z.RefinementCtx,
): void {
  const path = ['activities', activityIndex, 'choices'];
  if (new Set(activity.choices).size !== activity.choices.length) {
    ctx.addIssue({ code: 'custom', path, message: 'duplicate number choice' });
  }
  if (!activity.choices.includes(activity.count)) {
    ctx.addIssue({ code: 'custom', path, message: 'choices must include the count' });
  }
}
