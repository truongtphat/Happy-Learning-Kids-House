import { secondsPlayedToday } from '../daily-play';
import { getActiveChildId } from '../progress/active-child';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { secondsPlayedElsewhere } from './played-elsewhere';
import { getTimeLimitMinutes, isTimeUp } from './time-limit';

/**
 * Counts this device and what the last sync knew about the others, so it never waits for the network.
 * A storage problem never blocks play, so any error means not up.
 */
export async function isTimeUpNow(): Promise<boolean> {
  try {
    const childId = await getActiveChildId();
    if (childId === LOCAL_CHILD_ID) return false;
    const seconds = secondsPlayedToday(childId) + secondsPlayedElsewhere(childId);
    return isTimeUp(seconds, getTimeLimitMinutes(childId));
  } catch {
    return false;
  }
}
