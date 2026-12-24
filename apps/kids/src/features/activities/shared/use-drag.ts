import { type CSSProperties, type PointerEvent, useRef, useState } from 'react';

const DRAG_THRESHOLD_PX = 8;

type DragState = { itemId: string; startX: number; startY: number; dx: number; dy: number };

type DragOptions = {
  locked: boolean;
  onPlace: (itemId: string, targetId: string) => void;
};

/** Brings an item to a target: by dragging it, or by tapping first the item and then the target. */
export function useDrag({ locked, onPlace }: DragOptions) {
  const [heldId, setHeldId] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const suppressClick = useRef(false);

  function handleClick(itemId: string) {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setHeldId(heldId === itemId ? null : itemId);
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>, itemId: string) {
    suppressClick.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ itemId, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0 });
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>, itemId: string) {
    if (!drag || drag.itemId !== itemId) return;
    setDrag({ ...drag, dx: event.clientX - drag.startX, dy: event.clientY - drag.startY });
  }

  function handlePointerUp(event: PointerEvent<HTMLElement>, itemId: string) {
    if (!drag || drag.itemId !== itemId) return;
    const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
    if (distance > DRAG_THRESHOLD_PX) {
      suppressClick.current = true;
      // The click of this drag comes at once, or not at all; a later one is meant.
      setTimeout(() => (suppressClick.current = false));
      setHeldId(null);
      const targetId = targetIdAtPoint(event.clientX, event.clientY);
      if (targetId !== undefined && !locked) onPlace(itemId, targetId);
    }
    setDrag(null);
  }

  function dragStyle(itemId: string): CSSProperties | undefined {
    if (drag?.itemId !== itemId) return undefined;
    // Without pointer events, or the dragged item itself would be found under the pointer.
    return { transform: `translate(${drag.dx}px, ${drag.dy}px)`, pointerEvents: 'none' };
  }

  return {
    heldId,
    isDragged: (itemId: string) => drag?.itemId === itemId,
    /** For the button of an item, which also needs the class `touch-none`. */
    itemProps: (itemId: string) => ({
      'data-item-id': itemId,
      'aria-pressed': heldId === itemId,
      style: dragStyle(itemId),
      onClick: () => handleClick(itemId),
      onPointerDown: (event: PointerEvent<HTMLElement>) => handlePointerDown(event, itemId),
      onPointerMove: (event: PointerEvent<HTMLElement>) => handlePointerMove(event, itemId),
      onPointerUp: (event: PointerEvent<HTMLElement>) => handlePointerUp(event, itemId),
      onPointerCancel: () => setDrag(null),
    }),
    /** Call it when a target is tapped. False: no item was held. */
    placeHeld: (targetId: string): boolean => {
      if (heldId === null) return false;
      onPlace(heldId, targetId);
      setHeldId(null);
      return true;
    },
  };
}

/** The target under a pointer, found by its data attribute. */
function targetIdAtPoint(x: number, y: number): string | undefined {
  const element = document.elementFromPoint(x, y);
  return element?.closest<HTMLElement>('[data-target-id]')?.dataset.targetId;
}
