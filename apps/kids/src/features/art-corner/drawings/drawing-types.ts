import type { LocalizedText } from '@dreamylearn/language';

/** Stays on this device. It is never sent, and no part of it is counted or logged. */
export type Drawing = {
  id: string;
  childId: string;
  /** `null`: the blank page. */
  pictureId: string | null;
  /** Copied from the picture, so a removed picture keeps its name. */
  name: LocalizedText | null;
  /** Copied from the picture, so started work never changes. */
  lines: Blob | null;
  thumbnail: Blob;
  createdAt: string;
  updatedAt: string;
  /** The child's own date, so each drawing counts once a day. */
  lastWorkedOn: string;
};

/** One of the 16 parts of the paper. A part without paint has no row. */
export type DrawingTile = { drawingId: string; index: number; image: Blob };
