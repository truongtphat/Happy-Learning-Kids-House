import { describe, expect, it } from 'vitest';

import { MAP_PLACES, type MapPlaceId } from './island-places';

// The map on a 375 x 667 phone, the smallest size it is made for.
const MAP = { width: 1008, height: 567 };
const MIN_GAP = 12;
const MIN_TARGET = 56;

const areas = (Object.keys(MAP_PLACES) as MapPlaceId[]).map((id) => {
  const place = MAP_PLACES[id];
  const left = (place.left / 100) * MAP.width;
  const top = (place.top / 100) * MAP.height;
  return {
    id,
    left,
    top,
    right: left + (place.width / 100) * MAP.width,
    bottom: top + (place.height / 100) * MAP.height,
  };
});

describe('MAP_PLACES', () => {
  it('has a large enough area on the picture for every place', () => {
    for (const area of areas) {
      expect(area.right - area.left, area.id).toBeGreaterThanOrEqual(MIN_TARGET);
      expect(area.bottom - area.top, area.id).toBeGreaterThanOrEqual(MIN_TARGET);
      expect(area.left, area.id).toBeGreaterThanOrEqual(0);
      expect(area.right, area.id).toBeLessThanOrEqual(MAP.width);
      expect(area.top, area.id).toBeGreaterThanOrEqual(0);
      expect(area.bottom, area.id).toBeLessThanOrEqual(MAP.height);
    }
  });

  it('keeps the areas apart', () => {
    areas.forEach((a, index) => {
      for (const b of areas.slice(index + 1)) {
        const gap = Math.max(
          b.left - a.right,
          a.left - b.right,
          b.top - a.bottom,
          a.top - b.bottom,
        );
        expect(gap, `${a.id} and ${b.id}`).toBeGreaterThanOrEqual(MIN_GAP);
      }
    });
  });
});
