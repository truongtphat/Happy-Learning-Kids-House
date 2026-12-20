import { beforeEach, describe, expect, it } from 'vitest';

import { today } from '../eye-health/play-time';
import { loadDailyPlay, saveDailyPlay } from './daily-play-storage';

const NOW = new Date('2026-12-17T10:00:00.000Z');

beforeEach(() => {
  localStorage.clear();
});

describe('daily play storage', () => {
  it('savesAndLoadsPerChild', () => {
    saveDailyPlay('child-1', { date: today(NOW), seconds: 30 });
    saveDailyPlay('child-2', { date: today(NOW), seconds: 90 });

    expect(loadDailyPlay('child-1', NOW).seconds).toBe(30);
    expect(loadDailyPlay('child-2', NOW).seconds).toBe(90);
  });
});
