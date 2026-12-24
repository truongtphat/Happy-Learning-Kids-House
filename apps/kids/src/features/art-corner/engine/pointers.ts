import type { Pinch, Spot } from './zoom';

/** Two fingers put down within this time mean zooming. */
const PINCH_WITHIN_MS = 250;

export type PointerInput = Pick<
  PointerEvent,
  'pointerId' | 'pointerType' | 'button' | 'clientX' | 'clientY' | 'timeStamp'
>;

export interface PointerActions {
  startStroke(): void;
  continueStroke(): void;
  endStroke(): void;
  /** The mark was the first finger of a zoom, so it never happened. */
  takeBackStroke(): void;
  startPinch(pinch: Pinch): void;
  continuePinch(pinch: Pinch): void;
  endPinch(): void;
}

export interface Pointers {
  down(input: PointerInput): void;
  move(input: PointerInput): void;
  up(input: PointerInput): void;
  isBusy(): boolean;
}

/** Decides which finger draws. A hand that rests later, or beside a pen, does nothing. */
export function createPointers(actions: PointerActions): Pointers {
  const fingers = new Map<number, Spot>();
  let drawing: number | null = null;
  let startedAt = 0;
  let pinching = false;
  let hasPen = false;

  const meansPinch = (time: number): boolean =>
    fingers.size === 2 &&
    !pinching &&
    (drawing === null || (fingers.has(drawing) && time - startedAt < PINCH_WITHIN_MS));

  return {
    down(input) {
      if (input.button !== 0) return;
      if (input.pointerType === 'pen') hasPen = true;
      if (input.pointerType === 'touch') {
        fingers.set(input.pointerId, spotOf(input));
        if (meansPinch(input.timeStamp)) {
          if (drawing !== null) actions.takeBackStroke();
          drawing = null;
          pinching = true;
          actions.startPinch(pinchOf(fingers));
          return;
        }
        if (pinching || hasPen || fingers.size > 1) return;
      }
      if (drawing !== null) return;
      drawing = input.pointerId;
      startedAt = input.timeStamp;
      actions.startStroke();
    },
    move(input) {
      if (fingers.has(input.pointerId)) fingers.set(input.pointerId, spotOf(input));
      if (pinching) {
        if (fingers.size > 1) actions.continuePinch(pinchOf(fingers));
      } else if (input.pointerId === drawing) {
        actions.continueStroke();
      }
    },
    up(input) {
      fingers.delete(input.pointerId);
      if (pinching) {
        if (fingers.size > 0) return;
        pinching = false;
        actions.endPinch();
      } else if (input.pointerId === drawing) {
        drawing = null;
        actions.endStroke();
      }
    },
    isBusy: () => drawing !== null || pinching,
  };
}

function spotOf(input: PointerInput): Spot {
  return { x: input.clientX, y: input.clientY };
}

function pinchOf(fingers: ReadonlyMap<number, Spot>): Pinch {
  const [first, second] = [...fingers.values()];
  return {
    distance: Math.hypot(first!.x - second!.x, first!.y - second!.y) || 1,
    middle: { x: (first!.x + second!.x) / 2, y: (first!.y + second!.y) / 2 },
  };
}
