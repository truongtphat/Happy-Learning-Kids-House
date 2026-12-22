import {
  addCount,
  deviceClass,
  type Metric,
  type MetricCount,
  parseCounts,
  utcDay,
} from './metric-counters';

const STORAGE_KEY = 'dreamylearn.metrics';

/** Adds one to an anonymous total on this device. Never throws and never waits for the network. */
export function countMetric(metric: Metric, now: Date = new Date()): void {
  saveCounts(addCount(loadCounts(now), metric, currentDevice(), utcDay(now)));
}

export function loadCounts(now: Date = new Date()): MetricCount[] {
  try {
    return parseCounts(localStorage.getItem(STORAGE_KEY), now);
  } catch {
    return [];
  }
}

export function saveCounts(counts: MetricCount[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(counts));
  } catch {
    // Storage unavailable (private mode): these totals are not kept.
  }
}

export function currentDevice() {
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return deviceClass(window.innerWidth, window.innerHeight, isTouch);
}
