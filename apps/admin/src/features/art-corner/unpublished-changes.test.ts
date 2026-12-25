import { describe, expect, it } from 'vitest';

import { buildArtCorner, FISH, ROCKET } from './testing';
import { unpublishedChanges } from './unpublished-changes';

const kinds = (...change: Parameters<typeof buildArtCorner>) =>
  unpublishedChanges(buildArtCorner(...change)).map(({ kind }) => kind);

describe('unpublishedChanges', () => {
  it('is empty when children already have everything; hidden pictures do not count', () => {
    expect(kinds()).toEqual([]);
  });

  it('names new, changed and hidden pictures', () => {
    const shownRocket = { ...ROCKET, shown: true };
    expect(unpublishedChanges(buildArtCorner({ pictures: [FISH, shownRocket] }))).toEqual([
      { kind: 'added', name: ROCKET.name },
    ]);
    expect(kinds({ pictures: [{ ...FISH, theme: 'other' }] })).toEqual(['changed']);
    expect(kinds({ pictures: [{ ...FISH, mediaId: 'another' }] })).toEqual(['changed']);
    expect(kinds({ pictures: [{ ...FISH, shown: false }] })).toEqual(['removed']);
  });

  it('sees another order, other crayons and other sizes', () => {
    const corner = buildArtCorner();
    const first = corner.published!.pictures[0]!;
    const published = {
      ...corner.published!,
      pictures: [
        first,
        { ...first, id: 'rocket', name: ROCKET.name, theme: 'space', image: 'media-rocket.webp' },
      ],
    };
    expect(kinds({ pictures: [{ ...ROCKET, shown: true }, FISH], published })).toEqual(['order']);
    expect(kinds({ boxes: [{ ...corner.boxes[0]!, colors: ['#ffffff'] }] })).toEqual(['boxes']);
    expect(kinds({ sizes: [12, 60] })).toEqual(['sizes']);
  });

  it('lists everything before the first publishing', () => {
    expect(kinds({ published: null })).toEqual(['added', 'boxes', 'sizes']);
  });
});
