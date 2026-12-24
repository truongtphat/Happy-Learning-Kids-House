import { z } from 'zod';

import { type Activity, ACTIVITY_FORMATS } from './activities';
import type { Report } from './activities/contract';
import { contentLanguageSchema } from './content-language';
import { curriculumTagSchema } from './curriculum';
import { localizedTextSchema } from './localized-text';
import { lessonIdSchema } from './reserved-ids';

export const islandIdSchema = z.enum(['language', 'math', 'science', 'logic', 'stories']);
export type IslandId = z.infer<typeof islandIdSchema>;

type AnyActivity = { id: string; type: string };
type AnyFormat = {
  schema: z.ZodObject<{ type: z.ZodLiteral<string> }>;
  findProblems: (activity: never, report: Report) => void;
  answer: { isOwnWords?: (activity: never) => boolean };
};

/** The schema of a lesson that may use these formats; the app itself always uses all of them. */
export function lessonPackSchemaFor<TActivity extends AnyActivity>(formats: readonly AnyFormat[]) {
  // Safe: each format is asked only about activities of its own type.
  const activitySchema = z.discriminatedUnion(
    'type',
    formats.map(({ schema }) => schema) as [AnyFormat['schema'], ...AnyFormat['schema'][]],
  ) as unknown as z.ZodType<TActivity>;
  const formatByType = new Map(formats.map((format) => [format.schema.shape.type.value, format]));

  return z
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
        const report: Report = (path, message) =>
          ctx.addIssue({ code: 'custom', path: ['activities', activityIndex, ...path], message });

        if (seenActivityIds.has(activity.id)) report(['id'], 'duplicate activity id');
        seenActivityIds.add(activity.id);
        formatByType.get(activity.type)?.findProblems(activity as never, report);
      });

      // Own words do not count, so such a lesson would have no stars to earn.
      const isOwnWords = (activity: AnyActivity) =>
        formatByType.get(activity.type)?.answer.isOwnWords?.(activity as never) ?? false;
      if (pack.activities.every(isOwnWords))
        ctx.addIssue({
          code: 'custom',
          path: ['activities'],
          message: 'must have a question with a right answer',
        });
    });
}

export const lessonPackSchema = lessonPackSchemaFor<Activity>(ACTIVITY_FORMATS);

export type LessonPack = z.infer<typeof lessonPackSchema>;
