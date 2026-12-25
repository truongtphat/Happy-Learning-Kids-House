export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;
const SNAP_TO_WHOLE_PAPER = 1.1;

export type Spot = { x: number; y: number };

/** All in paper widths, so turning the tablet changes nothing. `x` and `y` move the paper's corner. */
export type View = { zoom: number; x: number; y: number };

export type Pinch = { distance: number; middle: Spot };

export const WHOLE_PAPER: View = { zoom: 1, x: 0, y: 0 };

/** The paper always fills its frame. */
export function keepInside({ zoom, x, y }: View): View {
  const kept = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
  // `|| 0` turns -0 into 0.
  const corner = (value: number): number => Math.min(0, Math.max(1 - kept, value)) || 0;
  return { zoom: kept, x: corner(x), y: corner(y) };
}

/** Zooms so that the spot of the paper comes to the middle. */
export function zoomAt(view: View, factor: number, spotOnPaper: Spot): View {
  const wanted = view.zoom * factor;
  if (wanted < SNAP_TO_WHOLE_PAPER) return WHOLE_PAPER;
  const zoom = Math.min(MAX_ZOOM, wanted);
  return keepInside({ zoom, x: 0.5 - spotOnPaper.x * zoom, y: 0.5 - spotOnPaper.y * zoom });
}

/** What lies between two fingers stays between them. Also used for the wheel, with one spot. */
export function followPinch(view: View, from: Pinch, to: Pinch): View {
  const wanted = (view.zoom * to.distance) / from.distance;
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, wanted));
  const held = {
    x: (from.middle.x - view.x) / view.zoom,
    y: (from.middle.y - view.y) / view.zoom,
  };
  return keepInside({ zoom, x: to.middle.x - held.x * zoom, y: to.middle.y - held.y * zoom });
}
