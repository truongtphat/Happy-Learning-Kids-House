import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

import { countDrawing } from '../../daily-play';
import { createDrawingEngine, type DrawingEngine } from '../engine/drawing-engine';
import { drawThumbnail } from '../engine/thumbnail';
import { createDrawingSaver, type DrawingSaver, type DrawingStart } from './drawing-saver';
import type { Drawing } from './drawing-types';
import { loadTiles } from './drawings-store';

export type DrawingDesk = {
  paper: RefObject<HTMLDivElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
  lines: RefObject<HTMLImageElement | null>;
};

const isStored = (drawing: Drawing | DrawingStart): drawing is Drawing => 'createdAt' in drawing;

/** Runs the engine on the desk and keeps the drawing. `drawing` stays the same while it is open. */
export function useDrawing(
  { paper, canvas, lines }: DrawingDesk,
  drawing: Drawing | DrawingStart,
  onNotSaved: () => void,
  isKept = true,
) {
  const [engine, setEngine] = useState<DrawingEngine | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [tools, setTools] = useState({ canUndo: false, canRedo: false, zoom: 1 });
  const saver = useRef<DrawingSaver | null>(null);
  const warn = useRef(onNotSaved);
  useEffect(() => {
    warn.current = onNotSaved;
  }, [onNotSaved]);

  useEffect(() => {
    const paint = canvas.current!;
    const running = createDrawingEngine(paper.current!, paint, (state) => {
      setTools(state);
      saver.current?.noteChange();
    });
    const saving = createDrawingSaver({
      engine: running,
      drawing,
      makeThumbnail: () => drawThumbnail(paint, lines.current),
      onWorkedOn: countDrawing,
      onNotSaved: () => warn.current(),
    });
    let isOpen = true;
    void open();

    const saveWhenHidden = (): void => {
      if (document.visibilityState === 'hidden') void saver.current?.saveNow();
    };
    document.addEventListener('visibilitychange', saveWhenHidden);

    return () => {
      isOpen = false;
      document.removeEventListener('visibilitychange', saveWhenHidden);
      const last = saver.current;
      saver.current = null;
      // The paper is needed until the last strokes are read.
      void (last?.saveNow() ?? Promise.resolve()).finally(() => {
        last?.stop();
        running.destroy();
      });
    };

    async function open(): Promise<void> {
      try {
        if (isStored(drawing)) await running.load(await loadTiles(drawing.id));
        if (!isOpen) return;
        if (isKept) saver.current = saving;
        setEngine(running);
      } catch {
        // Drawing on an empty paper would replace what is stored.
        if (isOpen) setHasFailed(true);
      }
    }
  }, [paper, canvas, lines, drawing, isKept]);

  const save = useCallback(async () => saver.current?.saveNow(), []);

  return { engine, hasFailed, tools, save };
}
