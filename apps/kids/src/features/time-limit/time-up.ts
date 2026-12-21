import { loadDailyPlay } from '../daily-play';
import { getActiveChildId } from '../progress/active-child';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { getTimeLimitMinutes, isTimeUp } from './time-limit';

/** A storage problem never blocks play, so any error means not up. */
export async function isTimeUpNow(): Promise<boolean> {
  try {
    const childId = await getActiveChildId();
    if (childId === LOCAL_CHILD_ID) return false;
    return isTimeUp(loadDailyPlay(childId).seconds, getTimeLimitMinutes(childId));
  } catch {
    return false;
  }
}
