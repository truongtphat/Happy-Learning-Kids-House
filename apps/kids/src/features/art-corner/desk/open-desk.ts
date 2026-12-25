import type { ArtCorner } from '@dreamylearn/lesson-schema';

import { loadArtCorner, loadPictureLines } from '../../packs';
import { getActiveChildId } from '../../progress/active-child';
import type { DrawingStart } from '../drawings/drawing-saver';
import type { Drawing } from '../drawings/drawing-types';
import { getDrawing } from '../drawings/drawings-store';
import { BLANK_PAGE } from './draw-address';

export type OpenDesk = { corner: ArtCorner; drawing: Drawing | DrawingStart };

/** A started drawing, also after the page was loaded again; otherwise a new one on the picture. */
export async function openDesk(drawingId: string, pictureId?: string): Promise<OpenDesk> {
  const [corner, childId] = await Promise.all([loadArtCorner(), getActiveChildId()]);
  const stored = await getDrawing(childId, drawingId);
  if (stored) return { corner, drawing: stored };
  const start = { id: drawingId, childId, pictureId: null, name: null, lines: null };
  if (pictureId === BLANK_PAGE) return { corner, drawing: start };
  const picture = corner.pictures.find(({ id }) => id === pictureId);
  if (!picture) throw new Error('Neither a drawing nor a picture');
  const lines = await loadPictureLines(picture);
  return { corner, drawing: { ...start, pictureId: picture.id, name: picture.name, lines } };
}
