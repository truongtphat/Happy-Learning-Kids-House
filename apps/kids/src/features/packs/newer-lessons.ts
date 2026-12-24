// Only in memory: after an update the app starts anew and may know them.
const newerLessonIds = new Set<string>();

export function markAsNewer(lessonId: string): void {
  newerLessonIds.add(lessonId);
}

/** A lesson that turned out to need a newer app; "next" goes past it for now. */
export function needsNewerApp(lessonId: string): boolean {
  return newerLessonIds.has(lessonId);
}
