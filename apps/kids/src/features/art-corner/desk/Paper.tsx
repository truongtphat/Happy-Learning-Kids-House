import { type PointerEvent, useEffect, useRef } from 'react';

import type { DrawingDesk } from '../drawings/use-drawing';
import { PAPER_COLOR, PAPER_SIZE } from '../engine/paper';

export type PaperProps = {
  paperRef: DrawingDesk['paper'];
  canvasRef: DrawingDesk['canvas'];
  label: string;
  lines: Blob | null;
  isReady: boolean;
  /** Width of the crayon on the paper, in points. */
  crayonSize: number;
  zoom: number;
};

/** Never renders during a stroke: the engine paints and moves the sheet by itself. */
export function Paper(props: PaperProps) {
  const { paperRef, canvasRef, label, lines, isReady, crayonSize, zoom } = props;
  const linesImage = useRef<HTMLImageElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const image = linesImage.current;
    if (!lines || !image) return;
    const address = URL.createObjectURL(lines);
    image.src = address;
    return () => URL.revokeObjectURL(address);
  }, [lines]);

  // Fingers and pens are seen where they draw; a mouse arrow does not show how wide the crayon is.
  const followMouse = (event: PointerEvent<HTMLDivElement>): void => {
    if (!ring.current) return;
    const frame = event.currentTarget.getBoundingClientRect();
    const width = (crayonSize / PAPER_SIZE) * frame.width * zoom;
    ring.current.hidden = event.pointerType !== 'mouse';
    ring.current.style.width = `${width}px`;
    ring.current.style.height = `${width}px`;
    ring.current.style.left = `${event.clientX - frame.left}px`;
    ring.current.style.top = `${event.clientY - frame.top}px`;
  };

  return (
    <div className="grid min-h-0 min-w-0 place-items-center [container-type:size] upright:order-first">
      <div
        ref={paperRef}
        role="img"
        aria-label={label}
        onPointerMove={followMouse}
        onPointerLeave={() => {
          if (ring.current) ring.current.hidden = true;
        }}
        className={`relative aspect-square w-[min(100cqw,100cqh)] cursor-none touch-none overflow-hidden rounded-sm shadow-soft ${isReady ? '' : 'pointer-events-none'}`}
        style={{ background: PAPER_COLOR }}
      >
        <div className="absolute inset-0 origin-top-left">
          <canvas
            ref={canvasRef}
            width={PAPER_SIZE}
            height={PAPER_SIZE}
            className="pointer-events-none absolute inset-0 size-full"
          />
          {lines ? (
            <img
              ref={linesImage}
              alt=""
              className="pointer-events-none absolute inset-0 size-full"
            />
          ) : null}
        </div>
        <div
          ref={ring}
          hidden
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink/55 ring-1 ring-card"
        />
      </div>
    </div>
  );
}
