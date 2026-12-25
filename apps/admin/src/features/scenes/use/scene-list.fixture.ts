import type { SceneListItem } from '../scenes-api';

export function buildSceneItem(slug: string, change: Partial<SceneListItem> = {}): SceneListItem {
  return {
    id: slug,
    slug,
    name: { en: slug, vi: slug },
    state: 'published',
    publishedVersion: 1,
    background: `${slug}.webp`,
    head: 'none',
    usedBy: [],
    ...change,
  };
}
