import { z } from 'zod';

import { contentLanguageSchema } from './content-language';
import { islandIdSchema } from './lesson-pack';
import { localizedTextSchema } from './localized-text';
import { lessonIdSchema } from './reserved-ids';
import { sceneRefSchema } from './scene';

export const lessonRefSchema = z.object({
  lessonId: lessonIdSchema,
  version: z.number().int().min(1),
  title: localizedTextSchema,
  scene: sceneRefSchema.optional(),
});
export const levelSchema = z.object({
  id: z.string().min(1),
  contentLanguage: contentLanguageSchema.optional(),
  title: localizedTextSchema,
  lessons: z.array(lessonRefSchema).min(1),
});
export const catalogIslandSchema = z.object({
  id: islandIdSchema,
  status: z.enum(['live', 'coming_soon']),
  scene: sceneRefSchema.optional(),
  levels: z.array(levelSchema),
});
export const catalogSchema = z
  .object({ schemaVersion: z.literal(1), islands: z.array(catalogIslandSchema).min(1) })
  .superRefine((catalog, ctx) => {
    const seenIslands = new Set<string>();
    const seenLessons = new Set<string>();

    catalog.islands.forEach((island, islandIndex) => {
      if (seenIslands.has(island.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['islands', islandIndex, 'id'],
          message: 'duplicate island',
        });
      }
      seenIslands.add(island.id);

      if (island.status === 'live' && island.levels.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['islands', islandIndex, 'levels'],
          message: 'live island needs a level',
        });
      }

      const seenLevels = new Set<string>();
      island.levels.forEach((level, levelIndex) => {
        if (seenLevels.has(level.id)) {
          ctx.addIssue({
            code: 'custom',
            path: ['islands', islandIndex, 'levels', levelIndex, 'id'],
            message: 'duplicate level',
          });
        }
        seenLevels.add(level.id);

        level.lessons.forEach((lesson, lessonIndex) => {
          if (seenLessons.has(lesson.lessonId)) {
            ctx.addIssue({
              code: 'custom',
              path: [
                'islands',
                islandIndex,
                'levels',
                levelIndex,
                'lessons',
                lessonIndex,
                'lessonId',
              ],
              message: 'duplicate lesson',
            });
          }
          seenLessons.add(lesson.lessonId);
        });
      });
    });
  });

export type LessonRef = z.infer<typeof lessonRefSchema>;
export type Level = z.infer<typeof levelSchema>;
export type CatalogIsland = z.infer<typeof catalogIslandSchema>;
export type Catalog = z.infer<typeof catalogSchema>;
