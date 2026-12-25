import { type PointerEvent, useRef } from 'react';

export type Point = { x: number; y: number };

type DragOptions<Start> = {
  /** What is remembered from before the drag; every step is counted from there. */
  onStart: () => Start;
  /** Size of the shown frame compared with the real one: 0.5 is half as large. */
  scale: number;
  /** In pixels of the frame, from where the drag began. */
  onDrag: (from: Start, moved: Point) => void;
  onEnd: () => void;
  /** The system took the pointer away, for example for a gesture of its own. */
  onCancel: () => void;
};

/** Pointer handlers for one handle: mouse, pen and finger alike. */
export function useDrag<Start>({ scale, onStart, onDrag, onEnd, onCancel }: DragOptions<Start>) {
  const drag = useRef<{ pointerId: number; start: Point; from: Start; hasMoved: boolean }>(
    undefined,
  );

  function finish(event: PointerEvent, done: () => void) {
    if (event.pointerId !== drag.current?.pointerId) return;
    const { hasMoved } = drag.current;
    drag.current = undefined;
    if (hasMoved) done();
  }

  return {
    onPointerDown(event: PointerEvent) {
      if (event.button !== 0 || drag.current) return;
      event.stopPropagation();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      const start = { x: event.clientX, y: event.clientY };
      drag.current = { pointerId: event.pointerId, start, from: onStart(), hasMoved: false };
    },
    onPointerMove(event: PointerEvent) {
      const current = drag.current;
      if (event.pointerId !== current?.pointerId) return;
      const x = (event.clientX - current.start.x) / scale;
      const y = (event.clientY - current.start.y) / scale;
      if (!current.hasMoved && x === 0 && y === 0) return;
      current.hasMoved = true;
      onDrag(current.from, { x, y });
    },
    onPointerUp: (event: PointerEvent) => finish(event, onEnd),
    onPointerCancel: (event: PointerEvent) => finish(event, onCancel),
  };
}
