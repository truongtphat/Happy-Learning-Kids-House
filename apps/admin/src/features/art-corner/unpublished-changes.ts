import type { ArtCorner, ArtName } from './art-corner-api';

export type UnpublishedChange = {
  kind: 'added' | 'changed' | 'removed' | 'order' | 'boxes' | 'sizes';
  name?: ArtName;
};

const isSame = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other);

/** What is different for children after publishing. */
export function unpublishedChanges(corner: ArtCorner): UnpublishedChange[] {
  const { published } = corner;
  const shown = corner.pictures.filter((picture) => picture.shown);
  const before = published?.pictures ?? [];
  const changes: UnpublishedChange[] = [];

  for (const { id, name, theme, mediaId } of shown) {
    const old = before.find((picture) => picture.id === id);
    if (!old) changes.push({ kind: 'added', name });
    else if (
      old.name.en !== name.en ||
      old.name.vi !== name.vi ||
      old.theme !== theme ||
      !old.image.startsWith(mediaId)
    ) {
      changes.push({ kind: 'changed', name });
    }
  }
  const shownIds = shown.map(({ id }) => id);
  for (const { id, name } of before) {
    if (!shownIds.includes(id)) changes.push({ kind: 'removed', name });
  }
  const beforeIds = before.map(({ id }) => id);
  const stayedNow = shownIds.filter((id) => beforeIds.includes(id));
  const stayedBefore = beforeIds.filter((id) => shownIds.includes(id));
  if (!isSame(stayedNow, stayedBefore)) changes.push({ kind: 'order' });

  const boxes = corner.boxes
    .filter((box) => box.shown && box.colors.length > 0)
    .map(({ id, name, colors }) => [id, name.en, name.vi, ...colors]);
  const oldBoxes = published?.boxes.map(({ id, name, colors }) => [
    id,
    name.en,
    name.vi,
    ...colors,
  ]);
  if (!isSame(boxes, oldBoxes)) changes.push({ kind: 'boxes' });
  if (!isSame(corner.sizes, published?.sizes.map(Number))) changes.push({ kind: 'sizes' });
  return changes;
}
