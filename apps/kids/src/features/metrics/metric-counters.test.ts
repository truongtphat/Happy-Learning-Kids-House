import { describe, expect, it } from 'vitest';

import {
  addCount,
  deviceClass,
  loadTimeBucket,
  type MetricCount,
  parseCounts,
  subtractCounts,
} from './metric-counters';

const NOW = new Date('2026-12-22T10:00:00.000Z');
const DAY = '2026-12-22';
const start: MetricCount = { name: 'lesson_start', device: 'phone', day: DAY, count: 1 };

describe('parseCounts', () => {
  it('starts empty for missing or unreadable values', () => {
    expect(parseCounts(null, NOW)).toEqual([]);
    expect(parseCounts('not json', NOW)).toEqual([]);
    expect(parseCounts('{}', NOW)).toEqual([]);
    expect(parseCounts('[null]', NOW)).toEqual([]);
  });

  it('drops days the API no longer accepts', () => {
    const kept = { ...start, day: '2026-12-15' };
    const expired = { ...start, day: '2026-12-14' };
    expect(parseCounts(JSON.stringify([kept, expired]), NOW)).toEqual([kept]);
  });
});

describe('addCount', () => {
  it('adds to the same counter and separates different ones', () => {
    let counts = addCount([], { name: 'lesson_start' }, 'phone', DAY);
    counts = addCount(counts, { name: 'lesson_start' }, 'phone', DAY);
    counts = addCount(counts, { name: 'activity_retry', bucket: 'sequence' }, 'phone', DAY);
    counts = addCount(counts, { name: 'activity_retry', bucket: 'drag-match' }, 'phone', DAY);
    expect(counts.map((entry) => entry.count)).toEqual([2, 1, 1]);
  });

  it('stops at the most the API accepts', () => {
    const counts = addCount([{ ...start, count: 500 }], { name: 'lesson_start' }, 'phone', DAY);
    expect(counts[0]?.count).toBe(500);
  });
});

describe('subtractCounts', () => {
  it('keeps what was counted while sending', () => {
    expect(subtractCounts([{ ...start, count: 3 }], [{ ...start, count: 2 }])).toEqual([start]);
    expect(subtractCounts([start], [start])).toEqual([]);
  });
});

describe('buckets', () => {
  it.each([
    [999, '<1s'],
    [1000, '1-3s'],
    [3000, '3-6s'],
    [6001, '>6s'],
  ])('puts %i ms in %s', (milliseconds, bucket) => {
    expect(loadTimeBucket(milliseconds)).toBe(bucket);
  });

  it.each([
    [375, 667, true, 'phone'],
    [667, 375, true, 'phone'],
    [820, 1180, true, 'tablet'],
    [1366, 768, false, 'desktop'],
  ])('calls %i x %i (touch: %s) a %s', (width, height, isTouch, device) => {
    expect(deviceClass(width, height, isTouch)).toBe(device);
  });
});
