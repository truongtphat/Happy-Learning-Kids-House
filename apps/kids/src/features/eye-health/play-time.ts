export const BREAK_INTERVAL_SECONDS = 15 * 60;
export const BREAK_PAUSE_SECONDS = 20;
export const TICK_SECONDS = 10;
export const PLAY_TIME_KEY = 'dreamylearn.playTime';

export type PlayTime = { date: string; playedSeconds: number; lastBreakAtSeconds: number };

export function today(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/** A new day starts from zero. */
export function readPlayTime(raw: string | null, now: Date): PlayTime {
  const fresh = { date: today(now), playedSeconds: 0, lastBreakAtSeconds: 0 };
  if (!raw) return fresh;
  try {
    const parsed = JSON.parse(raw) as Partial<PlayTime>;
    if (parsed.date !== fresh.date) return fresh;
    return {
      date: fresh.date,
      playedSeconds: Number(parsed.playedSeconds) || 0,
      lastBreakAtSeconds: Number(parsed.lastBreakAtSeconds) || 0,
    };
  } catch {
    return fresh;
  }
}

export function addPlay(playTime: PlayTime, seconds: number): PlayTime {
  return { ...playTime, playedSeconds: playTime.playedSeconds + seconds };
}

export function isBreakDue(playTime: PlayTime): boolean {
  return playTime.playedSeconds - playTime.lastBreakAtSeconds >= BREAK_INTERVAL_SECONDS;
}

export function takeBreak(playTime: PlayTime): PlayTime {
  return { ...playTime, lastBreakAtSeconds: playTime.playedSeconds };
}
