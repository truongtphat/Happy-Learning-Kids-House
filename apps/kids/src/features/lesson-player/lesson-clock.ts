/** A tablet left on the table does not count as learning. */
const MAX_SECONDS_PER_QUESTION = 300;

export interface LessonClock {
  /** Whole seconds since the last call, without the time the app was hidden. */
  take(): number;
  pause(): void;
  resume(): void;
}

export function createLessonClock(now: () => number, isVisible: () => boolean): LessonClock {
  let countedMs = 0;
  let runningSince = isVisible() ? now() : undefined;

  const count = (): void => {
    if (runningSince === undefined) return;
    const time = now();
    countedMs += time - runningSince;
    runningSince = time;
  };

  return {
    take() {
      count();
      const seconds = Math.floor(countedMs / 1000);
      // The rest of a second counts for the next question.
      countedMs -= seconds * 1000;
      return Math.min(seconds, MAX_SECONDS_PER_QUESTION);
    },
    pause() {
      count();
      runningSince = undefined;
    },
    resume() {
      runningSince ??= now();
    },
  };
}
