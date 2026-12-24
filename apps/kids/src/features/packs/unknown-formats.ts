import { ACTIVITY_TYPES } from '@dreamylearn/lesson-schema';

const KNOWN_TYPES = new Set<string>(ACTIVITY_TYPES);

/** Question types in a lesson file that this app has never heard of: a newer app made it. */
export function unknownFormats(lesson: unknown): string[] {
  const activities = (lesson as { activities?: unknown } | null)?.activities;
  if (!Array.isArray(activities)) return [];
  const types = activities.map((activity) => (activity as { type?: unknown } | null)?.type);
  return [...new Set(types)].filter(
    (type): type is string => typeof type === 'string' && type !== '' && !KNOWN_TYPES.has(type),
  );
}
