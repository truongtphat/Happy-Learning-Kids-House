import { z } from 'zod';

import { type ArtCorner, artCornerSchema } from './art-corner';
import { type Catalog, catalogSchema } from './catalog';
import { type LessonPack, lessonPackSchema } from './lesson-pack';
import { type PackManifest, packManifestSchema } from './pack-manifest';
import { type Scene, type SceneDraft, sceneDraftSchema, sceneSchema } from './scene';

export type Validated<T> = { ok: true; value: T } | { ok: false; errors: string[] };

function validateWith<T>(schema: z.ZodType<T>, data: unknown): Validated<T> {
  const result = schema.safeParse(data);
  if (result.success) return { ok: true, value: result.data };
  return {
    ok: false,
    errors: result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
  };
}

export type ValidationResult = Validated<LessonPack>;
export const validateLessonPack = (data: unknown): ValidationResult =>
  validateWith(lessonPackSchema, data);
export const validateManifest = (data: unknown): Validated<PackManifest> =>
  validateWith(packManifestSchema, data);
export const validateCatalog = (data: unknown): Validated<Catalog> =>
  validateWith(catalogSchema, data);
export const validateScene = (data: unknown): Validated<Scene> => validateWith(sceneSchema, data);
export const validateSceneDraft = (data: unknown): Validated<SceneDraft> =>
  validateWith(sceneDraftSchema, data);
export const validateArtCorner = (data: unknown): Validated<ArtCorner> =>
  validateWith(artCornerSchema, data);
