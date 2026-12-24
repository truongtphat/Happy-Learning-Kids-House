import type { LessonPack } from '@dreamylearn/lesson-schema';
import { authoringOf } from '@dreamylearn/lesson-schema/authoring';

import { collectArtNeeds, englishLabel, itemsOf } from './art-needs';

/** Sets `image` on every picture item that has art available. Returns a new lesson; the input is not changed. */
export function applyArt(
  lesson: LessonPack,
  availableSlugs: Set<string>,
): { lesson: LessonPack; used: string[] } {
  const slugByItem = new Map<string, string>();
  for (const need of collectArtNeeds(lesson)) {
    slugByItem.set(itemKey(need.activityId, need.label, need.symbol), need.slug);
  }

  const used = new Set<string>();
  const activities = lesson.activities.map((activity) =>
    authoringOf(activity.type).mapItems(activity, (item) => {
      if (!item.symbol) return item;
      const slug = slugByItem.get(itemKey(activity.id, englishLabel(item.label), item.symbol));
      if (!slug || !availableSlugs.has(slug)) return item;
      used.add(slug);
      return { ...item, image: `${slug}.webp` };
    }),
  );

  return { lesson: { ...lesson, activities }, used: [...used] };
}

/** Image file names that the lesson's items point at. */
export function imagesIn(lesson: LessonPack): string[] {
  return lesson.activities.flatMap((activity) =>
    itemsOf(activity).flatMap((item) => (item.image ? [item.image] : [])),
  );
}

function itemKey(activityId: string, label: string, symbol: string): string {
  return JSON.stringify([activityId, label, symbol]);
}
