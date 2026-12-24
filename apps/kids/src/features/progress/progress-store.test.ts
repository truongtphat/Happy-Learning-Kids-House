import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it } from 'vitest';

import { setActiveChildId } from './active-child';
import {
  getAllLessonProgress,
  getPendingEvents,
  markEventsSynced,
  recordCompletion,
  recordEvent,
} from './progress-store';
import { LOCAL_CHILD_ID } from './progress-types';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

beforeEach(async () => {
  const { progressDatabase } = await import('./db');
  await progressDatabase.progressEvents.clear();
  await progressDatabase.lessonProgress.clear();
});

describe('progress store', () => {
  it('records an event with id and time', async () => {
    const event = await recordEvent({
      lessonId: 'l1',
      lessonVersion: 1,
      type: 'started',
      payload: {},
    });

    expect(event.id).toMatch(UUID_PATTERN);
    expect(event.childId).toBe('local-child');
    expect(new Date(event.occurredAt).toISOString()).toBe(event.occurredAt);
  });

  it('keeps the time of a child, but not in the trial without an account', async () => {
    const answer = {
      lessonId: 'l1',
      lessonVersion: 1,
      type: 'answered' as const,
      payload: { correct: true, attempt: 1, seconds: 12 },
    };
    expect((await recordEvent(answer)).payload).toEqual({ correct: true, attempt: 1 });
    await setActiveChildId('child-1');
    expect((await recordEvent(answer)).payload).toEqual(answer.payload);
    await setActiveChildId(LOCAL_CHILD_ID);
  });

  it('queues events until they are synced', async () => {
    const first = await recordEvent({
      lessonId: 'l1',
      lessonVersion: 1,
      type: 'started',
      payload: {},
    });
    await recordEvent({ lessonId: 'l1', lessonVersion: 1, type: 'answered', payload: {} });

    expect(await getPendingEvents()).toHaveLength(2);

    await markEventsSynced([first.id], new Date().toISOString());

    expect(await getPendingEvents()).toHaveLength(1);
  });

  it('returns pending events oldest first', async () => {
    const first = await recordEvent({
      lessonId: 'l1',
      lessonVersion: 1,
      type: 'started',
      payload: {},
    });
    await new Promise((resolve) => setTimeout(resolve, 5));
    await recordEvent({ lessonId: 'l1', lessonVersion: 1, type: 'answered', payload: {} });

    const pending = await getPendingEvents();

    expect(pending[0]?.id).toBe(first.id);
  });

  it('limits pending events to one child before applying the limit', async () => {
    const { progressDatabase } = await import('./db');
    await progressDatabase.progressEvents.bulkAdd([
      {
        id: 'other-1',
        childId: 'other',
        lessonId: 'l1',
        lessonVersion: 1,
        type: 'started',
        payload: {},
        occurredAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'mine-1',
        childId: 'mine',
        lessonId: 'l1',
        lessonVersion: 1,
        type: 'started',
        payload: {},
        occurredAt: '2026-01-02T00:00:00.000Z',
      },
    ]);

    const pending = await getPendingEvents(1, 'mine');

    expect(pending.map((event) => event.id)).toEqual(['mine-1']);
  });

  it('completion stores best stars and an event', async () => {
    await recordCompletion({ lessonId: 'l1', lessonVersion: 1, stars: 2 });
    await recordCompletion({ lessonId: 'l1', lessonVersion: 1, stars: 1 });

    const [progress] = await getAllLessonProgress();
    const pending = await getPendingEvents();

    expect(progress).toMatchObject({ lessonId: 'l1', bestStars: 2, attempts: 2 });
    expect(pending.filter((event) => event.type === 'completed')).toHaveLength(2);
  });
});
