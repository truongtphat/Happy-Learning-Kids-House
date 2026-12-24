import type { ArtCorner } from '@dreamylearn/lesson-schema';

import type { Drawing } from './drawings/drawing-types';

export const ART_CORNER: ArtCorner = {
  schemaVersion: 1,
  pictures: [
    { id: 'fish', name: { en: 'Fish', vi: 'Cá' }, theme: 'sea', image: 'fish-1.webp' },
    {
      id: 'dino',
      name: { en: 'Dino', vi: 'Khủng long' },
      theme: 'dinosaurs',
      image: 'dino-1.webp',
    },
  ],
  boxes: [
    { id: 'bright', name: { en: 'Bright', vi: 'Rực rỡ' }, colors: ['#d8433b', '#2f62ae'] },
    { id: 'soft', name: { en: 'Soft', vi: 'Dịu nhẹ' }, colors: ['#fae7a0'] },
  ],
  sizes: [12, 24, 46],
};

export function buildDrawing(change: Partial<Drawing> = {}): Drawing {
  return {
    id: 'drawing-1',
    childId: 'mia',
    pictureId: 'fish',
    name: { en: 'Fish', vi: 'Cá' },
    lines: null,
    thumbnail: new Blob(['small']),
    createdAt: '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
    lastWorkedOn: '2026-12-20',
    ...change,
  };
}
