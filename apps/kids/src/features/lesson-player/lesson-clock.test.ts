import { expect, it } from 'vitest';

import { createLessonClock } from './lesson-clock';

function setUp(visible = true) {
  let time = 0;
  const clock = createLessonClock(
    () => time,
    () => visible,
  );
  const wait = (seconds: number): void => {
    time += seconds * 1000;
  };
  return { clock, wait };
}

it('gives the time since the last reading, and loses no part of a second', () => {
  const { clock, wait } = setUp();
  wait(10.6);
  expect(clock.take()).toBe(10);
  wait(4.6);
  expect(clock.take()).toBe(5);
  expect(clock.take()).toBe(0);
});

it('leaves out the time the app was hidden', () => {
  const { clock, wait } = setUp();
  wait(10);
  clock.pause();
  wait(100);
  clock.pause();
  clock.resume();
  clock.resume();
  wait(5);
  expect(clock.take()).toBe(15);
});

it('stands still when the lesson opens in the background', () => {
  const { clock, wait } = setUp(false);
  wait(50);
  clock.resume();
  wait(2);
  expect(clock.take()).toBe(2);
});

it('counts at most five minutes for one question', () => {
  const { clock, wait } = setUp();
  wait(2_000);
  expect(clock.take()).toBe(300);
  wait(3);
  expect(clock.take()).toBe(3);
});
