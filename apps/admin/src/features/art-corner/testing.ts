import type { ArtCorner } from './art-corner-api';

export const FISH = {
  id: 'fish',
  name: { en: 'Fish', vi: 'Cá' },
  theme: 'sea',
  mediaId: 'media-fish',
  shown: true,
};
export const ROCKET = {
  id: 'rocket',
  name: { en: 'Rocket', vi: '' },
  theme: 'space',
  mediaId: 'media-rocket',
  shown: false,
};

const BRIGHT = {
  id: 'bright',
  name: { en: 'Bright', vi: 'Rực rỡ' },
  colors: ['#d8433b', '#2f62ae'],
};

/** Fish is published, Rocket waits for its Vietnamese name. */
export function buildArtCorner(change: Partial<ArtCorner> = {}): ArtCorner {
  const { id, name, theme } = FISH;
  return {
    pictures: [FISH, ROCKET],
    boxes: [{ ...BRIGHT, shown: true }],
    sizes: [12, 48],
    published: {
      schemaVersion: 1,
      pictures: [{ id, name, theme, image: 'media-fish.webp' }],
      boxes: [BRIGHT],
      sizes: [12, 48],
    },
    ...change,
  };
}
