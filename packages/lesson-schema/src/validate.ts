import { type LessonPack, lessonPackSchema } from './lesson-pack';

export type ValidationResult = { ok: true; value: LessonPack } | { ok: false; errors: string[] };

export function validateLessonPack(data: unknown): ValidationResult {
  const result = lessonPackSchema.safeParse(data);
  if (result.success) return { ok: true, value: result.data };
  return {
    ok: false,
    errors: result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
  };
}
