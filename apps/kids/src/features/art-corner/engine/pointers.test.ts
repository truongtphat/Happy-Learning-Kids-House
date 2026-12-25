import { describe, expect, it } from 'vitest';

import { createPointers, type PointerInput } from './pointers';

function setUp() {
  const log: string[] = [];
  const pointers = createPointers({
    startStroke: () => log.push('start'),
    continueStroke: () => log.push('go on'),
    endStroke: () => log.push('end'),
    takeBackStroke: () => log.push('take back'),
    startPinch: () => log.push('pinch'),
    continuePinch: ({ distance, middle }) => log.push(`pinch ${distance} at ${middle.x}`),
    endPinch: () => log.push('pinch end'),
  });
  return { log, pointers };
}

function input(pointerId: number, change: Partial<PointerInput> = {}): PointerInput {
  return {
    pointerId,
    pointerType: 'touch',
    button: 0,
    clientX: pointerId * 100,
    clientY: 0,
    timeStamp: 0,
    ...change,
  };
}

const PEN = { pointerType: 'pen' };

describe('pointers', () => {
  it('draws with one finger', () => {
    const { log, pointers } = setUp();
    pointers.down(input(1));
    pointers.move(input(1));
    expect(pointers.isBusy()).toBe(true);
    pointers.up(input(1));
    expect(log).toEqual(['start', 'go on', 'end']);
    expect(pointers.isBusy()).toBe(false);
  });

  it('zooms with two fingers put down together, and takes the mark back', () => {
    const { log, pointers } = setUp();
    pointers.down(input(1));
    pointers.down(input(2, { timeStamp: 100 }));
    pointers.move(input(2, { clientX: 300 }));
    pointers.up(input(1));
    pointers.move(input(2));
    pointers.up(input(2));
    expect(log).toEqual(['start', 'take back', 'pinch', 'pinch 200 at 200', 'pinch end']);
  });

  it('ignores a hand that rests later', () => {
    const { log, pointers } = setUp();
    pointers.down(input(1));
    pointers.down(input(2, { timeStamp: 300 }));
    pointers.move(input(2));
    pointers.move(input(1));
    pointers.up(input(2));
    pointers.up(input(1));
    expect(log).toEqual(['start', 'go on', 'end']);
  });

  it('ignores a finger beside a pen', () => {
    const { log, pointers } = setUp();
    pointers.down(input(1, PEN));
    pointers.down(input(2));
    pointers.move(input(2));
    pointers.up(input(1, PEN));
    pointers.up(input(2));
    pointers.down(input(3));
    pointers.up(input(3));
    expect(log).toEqual(['start', 'end']);
  });

  it('ends the stroke when the system takes the finger away', () => {
    const { log, pointers } = setUp();
    pointers.down(input(1));
    // The same call serves pointerup, pointercancel and lostpointercapture.
    pointers.up(input(1));
    pointers.up(input(1));
    expect(log).toEqual(['start', 'end']);
  });

  it('ignores other mouse buttons', () => {
    const { log, pointers } = setUp();
    pointers.down(input(1, { pointerType: 'mouse', button: 2 }));
    expect(log).toEqual([]);
  });
});
