import type { IslandId } from '@dreamylearn/lesson-schema';

/** A place the child can go to on the map: an island, the boat with the path their adult made, or the raft of the Art corner. */
export type MapPlaceId = IslandId | 'path' | 'art';

export type MapPlace = {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Top-left corner of Nunu when this is the current place. The raft never is: "Next" is always a lesson. */
  nunu?: { left: number; top: number };
};

/**
 * Touch areas on the world map, in percent of the picture. They are smaller than the drawn islands
 * where two of those come close, so a finger between them never opens the wrong one.
 */
export const MAP_PLACES: Record<MapPlaceId, MapPlace> = {
  path: { left: 8, top: 74, width: 17, height: 15, nunu: { left: 26, top: 68 } },
  language: { left: 4.5, top: 27, width: 21.5, height: 41, nunu: { left: 5, top: 37 } },
  math: { left: 28, top: 17, width: 24, height: 29, nunu: { left: 28, top: 17 } },
  science: { left: 35, top: 54, width: 28, height: 32, nunu: { left: 53, top: 56 } },
  logic: { left: 60, top: 26, width: 21, height: 23, nunu: { left: 60, top: 26 } },
  // Below the stickers button, also on a phone held sideways.
  art: { left: 85.5, top: 37.5, width: 13, height: 17 },
  stories: { left: 69, top: 57, width: 26.5, height: 31.5, nunu: { left: 70, top: 60 } },
};
