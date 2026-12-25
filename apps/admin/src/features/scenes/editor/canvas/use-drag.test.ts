import { renderHook } from '@testing-library/react';
import type { PointerEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { useDrag } from './use-drag';

const at = (clientX: number, clientY: number, pointerId = 1) =>
  ({
    button: 0,
    clientX,
    clientY,
    pointerId,
    currentTarget: {},
    stopPropagation: () => undefined,
  }) as unknown as PointerEvent;

function setup() {
  const options = {
    scale: 0.5,
    onStart: vi.fn(() => 'start'),
    onDrag: vi.fn(),
    onEnd: vi.fn(),
    onCancel: vi.fn(),
  };
  const { result } = renderHook(() => useDrag(options));
  return { ...options, handlers: result.current };
}

describe('useDrag', () => {
  it('counts in pixels of the frame, from where the drag began', () => {
    const { handlers, onDrag, onEnd } = setup();
    handlers.onPointerDown(at(100, 100));
    handlers.onPointerMove(at(110, 95));
    handlers.onPointerMove(at(120, 95));
    expect(onDrag.mock.calls).toEqual([
      ['start', { x: 20, y: -10 }],
      ['start', { x: 40, y: -10 }],
    ]);
    handlers.onPointerUp(at(120, 95));
    handlers.onPointerMove(at(200, 200));
    expect(onEnd).toHaveBeenCalledOnce();
    expect(onDrag).toHaveBeenCalledTimes(2);
  });

  it('says so when the pointer is taken away', () => {
    const { handlers, onEnd, onCancel } = setup();
    handlers.onPointerDown(at(0, 0));
    handlers.onPointerMove(at(5, 5));
    handlers.onPointerCancel(at(5, 5));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('is not a drag without a move, and ignores a second finger', () => {
    const { handlers, onDrag, onEnd } = setup();
    handlers.onPointerDown(at(0, 0));
    handlers.onPointerDown(at(50, 50, 2));
    handlers.onPointerMove(at(60, 60, 2));
    handlers.onPointerUp(at(0, 0));
    expect(onDrag).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
  });
});
