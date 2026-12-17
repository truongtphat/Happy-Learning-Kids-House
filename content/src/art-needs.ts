import type { Activity, Item, ItemLabel, LessonPack } from '@dreamylearn/lesson-schema';

import { artSlug } from './art-slug';

export type ArtNeed = {
  lessonId: string;
  activityId: string;
  slug: string;
  label: string;
  symbol: string;
};

// Dot groups ("two dots") are drawn by the app, not art.
const DOT_GROUP = /(^|-)dots?$/;

/** Lists emoji-only picture items: they still need an image file named after their English label. */
export function collectArtNeeds(lesson: LessonPack): ArtNeed[] {
  return lesson.activities.flatMap((activity) =>
    itemsOf(activity).flatMap((item) => {
      const need = toArtNeed(lesson.lessonId, activity.id, item);
      return need ? [need] : [];
    }),
  );
}

export function itemsOf(activity: Activity): Item[] {
  switch (activity.type) {
    case 'listen-and-pick':
    case 'tap-choice':
      return activity.choices;
    case 'drag-match':
      return activity.pairs.flatMap((pair) => [pair.item, pair.target]);
    case 'sequence':
      return activity.items;
    case 'count-objects':
      return [activity.object];
  }
}

function toArtNeed(lessonId: string, activityId: string, item: Item): ArtNeed | undefined {
  if (!item.symbol || item.image) return undefined;
  const label = englishLabel(item.label);
  const slug = artSlug(label);
  if (!slug || /\d/.test(label) || label.trim().length === 1 || DOT_GROUP.test(slug)) {
    return undefined;
  }
  return { lessonId, activityId, slug, label, symbol: item.symbol };
}

export function englishLabel(label: ItemLabel): string {
  return typeof label === 'string' ? label : label.en;
}
