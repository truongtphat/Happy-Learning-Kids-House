import type { SceneListItem } from '../scenes-api';

/** Scenes made to start from, by their short name. They are normal scenes that are copied. */
const TEMPLATE_SLUGS = ['forest', 'sea'];

export const isArchived = ({ state }: Pick<SceneListItem, 'state'>) => state === 'archived';

export const isTemplate = ({ slug }: Pick<SceneListItem, 'slug'>) => TEMPLATE_SLUGS.includes(slug);

/** Only published scenes can be shown to children. */
export const canBeShown = (scene: SceneListItem) =>
  !isArchived(scene) && scene.publishedVersion !== null;

/** What a new scene can start from; archived scenes come back first. */
export function sceneSources(scenes: readonly SceneListItem[]) {
  const usable = scenes.filter((scene) => !isArchived(scene));
  return {
    templates: usable
      .filter(isTemplate)
      .sort((a, b) => TEMPLATE_SLUGS.indexOf(a.slug) - TEMPLATE_SLUGS.indexOf(b.slug)),
    others: usable.filter((scene) => !isTemplate(scene)),
  };
}
