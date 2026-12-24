import type { LessonDraft } from './draft-ops';

export type LessonAdvice = { key: string; values: Record<string, number> };

const MAX_FORMATS = 4;
const LAST_QUESTIONS = 2;

/** What would make the lesson easier for children. Unlike a check, it never stops a review. */
export function collectAdvice(draft: LessonDraft): LessonAdvice[] {
  const types = (draft.activities ?? []).map(({ type }) => type);
  const formats = new Set(types).size;
  const typedEarly = types.flatMap((type, index) =>
    type === 'short-answer' && index < types.length - LAST_QUESTIONS ? [index + 1] : [],
  );
  return [
    ...(formats > MAX_FORMATS
      ? [{ key: 'editor.advice.manyFormats', values: { formats, max: MAX_FORMATS } }]
      : []),
    ...typedEarly.map((number) => ({ key: 'editor.advice.typedEarly', values: { number } })),
  ];
}
