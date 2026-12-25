import { useCallback, useReducer } from 'react';

export const MAX_STEPS = 50;

type History<T> = {
  past: readonly T[];
  value: T;
  future: readonly T[];
  /** Name of the drag or slider that is still moving. */
  gesture?: string;
};

type Action<T> =
  | { type: 'change'; change: (value: T) => T; gesture?: string }
  | { type: 'end' | 'cancel' | 'undo' | 'redo' }
  | { type: 'reset'; value: T };

function reduce<T>(history: History<T>, action: Action<T>): History<T> {
  const { past, value, future, gesture } = history;
  switch (action.type) {
    case 'change': {
      const next = action.change(value);
      if (next === value) return history;
      const isSameGesture = action.gesture !== undefined && action.gesture === gesture;
      return {
        past: isSameGesture ? past : [...past, value].slice(-MAX_STEPS),
        value: next,
        future: [],
        gesture: action.gesture,
      };
    }
    case 'end':
      return gesture === undefined ? history : { past, value, future };
    case 'cancel': {
      const before = past.at(-1);
      if (gesture === undefined || before === undefined) return history;
      return { past: past.slice(0, -1), value: before, future };
    }
    case 'undo': {
      const previous = past.at(-1);
      if (previous === undefined) return history;
      return { past: past.slice(0, -1), value: previous, future: [value, ...future] };
    }
    case 'redo': {
      const [next, ...later] = future;
      if (next === undefined) return history;
      return { past: [...past, value], value: next, future: later };
    }
    case 'reset':
      return { past: [], value: action.value, future: [] };
  }
}

/** Undo and redo. Changes with the same `gesture` are one step until `endGesture`. */
export function useSceneHistory<T>(initial: T) {
  const [history, dispatch] = useReducer(reduce<T>, { past: [], value: initial, future: [] });
  return {
    value: history.value,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    change: useCallback(
      (change: (value: T) => T, gesture?: string) => dispatch({ type: 'change', change, gesture }),
      [],
    ),
    endGesture: useCallback(() => dispatch({ type: 'end' }), []),
    /** Puts back what was there before the gesture. */
    cancelGesture: useCallback(() => dispatch({ type: 'cancel' }), []),
    undo: useCallback(() => dispatch({ type: 'undo' }), []),
    redo: useCallback(() => dispatch({ type: 'redo' }), []),
    reset: useCallback((value: T) => dispatch({ type: 'reset', value }), []),
  };
}
