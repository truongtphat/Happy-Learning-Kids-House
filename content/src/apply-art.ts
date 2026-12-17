import type { Activity, Item, LessonPack } from '@dreamylearn/lesson-schema';

import { collectArtNeeds, englishLabel, itemsOf } from './art-needs';

type ItemMapper = <T extends Item>(item: T) => T;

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
    mapItems(activity, (item) => {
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

function mapItems(activity: Activity, mapItem: ItemMapper): Activity {
  switch (activity.type) {
    case 'listen-and-pick':
    case 'tap-choice':
      return { ...activity, choices: activity.choices.map(mapItem) };
    case 'drag-match':
      return {
        ...activity,
        pairs: activity.pairs.map((pair) => ({
          ...pair,
          item: mapItem(pair.item),
          target: mapItem(pair.target),
        })),
      };
    case 'sequence':
      return { ...activity, items: activity.items.map(mapItem) };
    case 'count-objects':
      return { ...activity, object: mapItem(activity.object) };
  }
}
