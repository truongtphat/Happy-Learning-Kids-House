import { type Crayon, createCrayonTip } from './crayon';
import { createHistory, type Step } from './history';
import { createLayers } from './layers';
import { type Area, freeCanvas, joinAreas, PAPER_SIZE } from './paper';
import { createPointers } from './pointers';
import { createStrokePath, type PathPoint, type StrokePath } from './stroke-path';
import { type TileIndex, tilesTouching } from './tiles';
import { followPinch, type Pinch, type Spot, type View, WHOLE_PAPER, zoomAt } from './zoom';

const FINGER_PRESSURE = 0.5;
const WHEEL_STEPS_PER_ZOOM = 200;

export type EngineState = { canUndo: boolean; canRedo: boolean; zoom: number };

export interface DrawingEngine {
  setCrayon(crayon: Crayon): void;
  undo(): void;
  redo(): void;
  zoomBy(factor: number): void;
  /** Resolves when no finger is down. */
  whenIdle(): Promise<void>;
  /** Parts of the paper changed since the last call. */
  takeChangedTiles(): TileIndex[];
  /** `null`: nothing is painted there. */
  readTile(index: TileIndex): Promise<Blob | null>;
  load(tiles: readonly (Blob | null)[]): Promise<void>;
  destroy(): void;
}

/**
 * `paper` is the frame that catches the fingers. The parent of `canvas` moves when zooming, with
 * the printed lines on it.
 */
export function createDrawingEngine(
  paper: HTMLElement,
  canvas: HTMLCanvasElement,
  onChange: (state: EngineState) => void,
): DrawingEngine {
  const sheet = canvas.parentElement!;
  const layers = createLayers(canvas);
  const tip = createCrayonTip(layers.paint, layers.wet);
  const history = createHistory<HTMLCanvasElement>(freeCanvas);
  const changedTiles = new Set<TileIndex>();
  const idleCalls: (() => void)[] = [];
  const listening = new AbortController();

  let crayon: Crayon = { color: '#33302e', size: 46, erasing: false };
  let strokeCrayon = crayon;
  let path: StrokePath | null = null;
  let strokeArea: Area | null = null;
  let event: PointerEvent;
  let view: View = WHOLE_PAPER;
  let pinchStart: { view: View; pinch: Pinch } | null = null;
  let lastDrawnAt: Spot = { x: 0.5, y: 0.5 };

  const report = (): void =>
    onChange({ canUndo: history.canUndo(), canRedo: history.canRedo(), zoom: view.zoom });

  const markChanged = (area: Area): void =>
    tilesTouching(area).forEach((index) => changedTiles.add(index));

  const show = (next: View): void => {
    view = next;
    sheet.style.transform =
      view.zoom === 1 ? '' : `translate(${view.x * 100}%, ${view.y * 100}%) scale(${view.zoom})`;
  };

  const stamp = (points: readonly PathPoint[]): void => {
    if (points.length > 0) strokeArea = joinAreas(strokeArea, tip.stamp(points, strokeCrayon));
  };

  const becomeIdle = (): void => {
    report();
    idleCalls.splice(0).forEach((resolve) => resolve());
  };

  const inFrame = ({ distance, middle }: Pinch): Pinch => {
    const frame = paper.getBoundingClientRect();
    return {
      distance,
      middle: {
        x: (middle.x - frame.left) / frame.width,
        y: (middle.y - frame.top) / frame.height,
      },
    };
  };

  const pointers = createPointers({
    startStroke() {
      layers.remember();
      // A crayon chosen by another finger during the stroke counts from the next one.
      strokeCrayon = crayon;
      strokeArea = null;
      const start = pointOnPaper(event, sheet.getBoundingClientRect());
      path = createStrokePath(start, Math.max(2, strokeCrayon.size * 0.11));
      stamp([start, start, start]);
    },
    continueStroke() {
      const bounds = sheet.getBoundingClientRect();
      stamp(allSteps(event).flatMap((step) => path!.moveTo(pointOnPaper(step, bounds))));
    },
    endStroke() {
      const last = path!.last();
      stamp([last]);
      path = null;
      lastDrawnAt = { x: last.x / PAPER_SIZE, y: last.y / PAPER_SIZE };
      if (strokeArea) {
        history.add({ area: strokeArea, picture: layers.cutFromBefore(strokeArea) });
        markChanged(strokeArea);
      }
      becomeIdle();
    },
    takeBackStroke() {
      path = null;
      layers.restore();
      // A save may have read the paper in the meantime.
      if (strokeArea) markChanged(strokeArea);
    },
    startPinch(pinch) {
      pinchStart = { view, pinch: inFrame(pinch) };
    },
    continuePinch(pinch) {
      if (pinchStart) show(followPinch(pinchStart.view, pinchStart.pinch, inFrame(pinch)));
    },
    endPinch() {
      pinchStart = null;
      becomeIdle();
    },
  });

  const putBack = (step: Step<HTMLCanvasElement> | undefined): void => {
    if (!step) return;
    layers.putBack(step.area, step.picture);
    freeCanvas(step.picture);
    markChanged(step.area);
    report();
  };

  const listen = <Name extends keyof HTMLElementEventMap>(
    name: Name,
    act: (event: HTMLElementEventMap[Name]) => void,
  ): void => paper.addEventListener(name, act, { signal: listening.signal, passive: false });

  listen('pointerdown', (down) => {
    down.preventDefault();
    event = down;
    pointers.down(down);
    if (down.button === 0) capture(paper, down.pointerId);
  });
  listen('pointermove', (move) => {
    event = move;
    pointers.move(move);
  });
  listen('pointerup', pointers.up);
  listen('pointercancel', pointers.up);
  // Some browsers lose a finger without telling. After a normal lift this does nothing.
  listen('lostpointercapture', pointers.up);
  listen('contextmenu', (menu) => menu.preventDefault());
  listen('wheel', (wheel) => {
    wheel.preventDefault();
    if (pointers.isBusy()) return;
    const from = inFrame({ distance: 1, middle: { x: wheel.clientX, y: wheel.clientY } });
    const { width, height } = paper.getBoundingClientRect();
    const to = wheel.ctrlKey
      ? { ...from, distance: Math.exp(-wheel.deltaY / WHEEL_STEPS_PER_ZOOM) }
      : {
          distance: 1,
          middle: {
            x: from.middle.x - wheel.deltaX / width,
            y: from.middle.y - wheel.deltaY / height,
          },
        };
    show(followPinch(view, from, to));
    report();
  });

  return {
    setCrayon(next) {
      crayon = next;
    },
    undo() {
      if (!pointers.isBusy()) putBack(history.undo(layers.cutFromPaint));
    },
    redo() {
      if (!pointers.isBusy()) putBack(history.redo(layers.cutFromPaint));
    },
    zoomBy(factor) {
      if (pointers.isBusy()) return;
      show(zoomAt(view, factor, lastDrawnAt));
      report();
    },
    whenIdle: () =>
      pointers.isBusy() ? new Promise((resolve) => idleCalls.push(resolve)) : Promise.resolve(),
    takeChangedTiles() {
      const tiles = [...changedTiles];
      changedTiles.clear();
      return tiles;
    },
    readTile: layers.readTile,
    async load(tiles) {
      await layers.load(tiles);
      history.clear();
      changedTiles.clear();
      show(WHOLE_PAPER);
      report();
    },
    destroy() {
      listening.abort();
      idleCalls.splice(0).forEach((resolve) => resolve());
      history.clear();
      layers.free();
    },
  };
}

function pointOnPaper(event: PointerEvent, sheet: DOMRect): PathPoint {
  return {
    x: ((event.clientX - sheet.left) / sheet.width) * PAPER_SIZE,
    y: ((event.clientY - sheet.top) / sheet.height) * PAPER_SIZE,
    pressure: event.pointerType === 'pen' && event.pressure ? event.pressure : FINGER_PRESSURE,
  };
}

/** A fast hand moves several times per picture on the screen. */
function allSteps(event: PointerEvent): PointerEvent[] {
  const steps = event.getCoalescedEvents?.() ?? [];
  return steps.length > 0 ? steps : [event];
}

function capture(paper: HTMLElement, pointerId: number): void {
  try {
    paper.setPointerCapture(pointerId);
  } catch {
    // The finger is already gone again; its lift was or will be reported.
  }
}
