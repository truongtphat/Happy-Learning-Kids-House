import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MAX_STEPS, useSceneHistory } from './use-scene-history';

function setup() {
  const { result } = renderHook(() => useSceneHistory(0));
  const set = (value: number, gesture?: string) =>
    act(() => result.current.change(() => value, gesture));
  return { result, set };
}

describe('useSceneHistory', () => {
  it('counts a drag as one step, and the next drag as another', () => {
    const { result, set } = setup();
    set(1, 'move f1');
    set(2, 'move f1');
    act(() => result.current.endGesture());
    set(3, 'move f1');
    act(() => result.current.undo());
    expect(result.current.value).toBe(2);
    act(() => result.current.undo());
    expect(result.current.value).toBe(0);
    expect(result.current.canUndo).toBe(false);
  });

  it('puts the old value back when a drag is cancelled', () => {
    const { result, set } = setup();
    set(1);
    set(2, 'move f1');
    set(3, 'move f1');
    act(() => result.current.cancelGesture());
    expect(result.current.value).toBe(1);
    act(() => result.current.cancelGesture());
    expect(result.current.value).toBe(1);
  });

  it('keeps 50 steps', () => {
    const { result, set } = setup();
    for (let value = 1; value <= MAX_STEPS + 1; value += 1) set(value);
    for (let step = 0; step <= MAX_STEPS; step += 1) act(() => result.current.undo());
    expect(result.current.value).toBe(1);
  });

  it('does a step again until something new is done', () => {
    const { result, set } = setup();
    set(1);
    act(() => result.current.undo());
    act(() => result.current.redo());
    expect(result.current.value).toBe(1);
    act(() => result.current.undo());
    set(5);
    expect(result.current.canRedo).toBe(false);
  });

  it('ignores a change that changes nothing, and starts again after a reset', () => {
    const { result, set } = setup();
    set(0);
    expect(result.current.canUndo).toBe(false);
    set(1);
    act(() => result.current.reset(9));
    expect(result.current).toMatchObject({ value: 9, canUndo: false, canRedo: false });
  });
});
