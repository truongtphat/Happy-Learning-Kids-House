import { describe, expect, it, vi } from 'vitest';

import { createHistory } from './history';
import type { Area } from './paper';

const SMALL: Area = { x: 0, y: 0, width: 10, height: 10 };
const WHOLE: Area = { x: 0, y: 0, width: 1400, height: 1400 };

function setUp() {
  const free = vi.fn();
  const history = createHistory<string>(free);
  const add = (picture: string, area = SMALL): void => history.add({ area, picture });
  const undoAll = (): string[] => {
    const pictures: string[] = [];
    for (let step = history.undo(() => 'now'); step; step = history.undo(() => 'now')) {
      pictures.push(step.picture);
    }
    return pictures;
  };
  return { history, add, undoAll, free };
}

describe('history', () => {
  it('goes back and forward again', () => {
    const { history, add } = setUp();
    add('empty');
    expect(history.undo(() => 'red')).toEqual({ area: SMALL, picture: 'empty' });
    expect([history.canUndo(), history.canRedo()]).toEqual([false, true]);
    expect(history.redo(() => 'empty')).toEqual({ area: SMALL, picture: 'red' });
    expect(history.undo(() => 'red')?.picture).toBe('empty');
  });

  it('drops the first step at the 41st', () => {
    const { add, undoAll, free } = setUp();
    for (let step = 1; step <= 41; step += 1) add(`${step}`);
    expect(free).toHaveBeenCalledExactlyOnceWith('1');
    expect(undoAll()).toHaveLength(40);
  });

  it('drops large steps earlier, to spare memory', () => {
    const { add, undoAll } = setUp();
    for (let step = 1; step <= 13; step += 1) add(`${step}`, WHOLE);
    expect(undoAll()).toHaveLength(12);
  });

  it('forgets the way forward after a new stroke', () => {
    const { history, add, free } = setUp();
    add('empty');
    history.undo(() => 'red');
    add('empty again');
    expect(history.canRedo()).toBe(false);
    expect(free).toHaveBeenCalledExactlyOnceWith('red');
  });

  it('frees everything when cleared', () => {
    const { history, add, free } = setUp();
    add('one');
    add('two');
    history.undo(() => 'now');
    history.clear();
    expect(free.mock.calls.flat().sort()).toEqual(['now', 'one']);
    expect([history.canUndo(), history.canRedo()]).toEqual([false, false]);
  });
});
