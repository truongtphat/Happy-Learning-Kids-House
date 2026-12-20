export const TIME_LIMIT_OPTIONS = [0, 15, 30, 45, 60] as const;
export type TimeLimitMinutes = (typeof TIME_LIMIT_OPTIONS)[number];

export const timeLimitKey = (childId: string) => `dreamylearn.timeLimit.${childId}`;

function isTimeLimitOption(value: number): value is TimeLimitMinutes {
  return (TIME_LIMIT_OPTIONS as readonly number[]).includes(value);
}

/** Unknown or unreadable values mean no limit. */
export function parseTimeLimit(raw: string | null): TimeLimitMinutes {
  const value = Number(raw);
  return isTimeLimitOption(value) ? value : 0;
}

export function getTimeLimitMinutes(childId: string): TimeLimitMinutes {
  let raw: string | null;
  try {
    raw = localStorage.getItem(timeLimitKey(childId));
  } catch {
    raw = null;
  }
  return parseTimeLimit(raw);
}

export function setTimeLimitMinutes(childId: string, minutes: number): void {
  if (!isTimeLimitOption(minutes)) return;
  try {
    localStorage.setItem(timeLimitKey(childId), String(minutes));
  } catch {
    // Storage unavailable (private mode): the limit is not kept.
  }
}

export function isTimeUp(playedSeconds: number, limitMinutes: number): boolean {
  return limitMinutes > 0 && playedSeconds >= limitMinutes * 60;
}
