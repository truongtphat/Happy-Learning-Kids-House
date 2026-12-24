export const ART_CORNER_ADDRESS = '/draw';
export const BLANK_PAGE = 'blank';

export function drawingAddress(drawingId: string): string {
  return `${ART_CORNER_ADDRESS}/${encodeURIComponent(drawingId)}`;
}

/** The id is chosen before the first stroke, so loading the page again finds the drawing. */
export function newDrawingAddress(pictureId: string, drawingId: string = crypto.randomUUID()) {
  return `${ART_CORNER_ADDRESS}/new/${encodeURIComponent(pictureId)}/${drawingId}`;
}
