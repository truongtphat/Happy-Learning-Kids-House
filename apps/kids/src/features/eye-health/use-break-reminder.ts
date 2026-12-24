import { useEffect, useRef, useState } from 'react';

import { passBreakGate } from './break-gate';
import {
  addPlay,
  isBreakDue,
  PLAY_TIME_KEY,
  type PlayTime,
  readPlayTime,
  takeBreak,
  TICK_SECONDS,
} from './play-time';

function loadPlayTime(): PlayTime {
  try {
    return readPlayTime(localStorage.getItem(PLAY_TIME_KEY), new Date());
  } catch {
    return readPlayTime(null, new Date());
  }
}

function savePlayTime(playTime: PlayTime) {
  try {
    localStorage.setItem(PLAY_TIME_KEY, JSON.stringify(playTime));
  } catch {
    // Storage unavailable (private mode): keep counting in memory only.
  }
}

export function useBreakReminder(): { breakDue: boolean; finishBreak: () => void } {
  const [breakDue, setBreakDue] = useState(false);
  const breakDueRef = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible' || breakDueRef.current) return;
      const playTime = addPlay(loadPlayTime(), TICK_SECONDS);
      savePlayTime(playTime);
      if (isBreakDue(playTime)) {
        breakDueRef.current = true;
        passBreakGate(() => setBreakDue(true));
      }
    }, TICK_SECONDS * 1000);
    return () => clearInterval(timer);
  }, []);

  function finishBreak() {
    savePlayTime(takeBreak(loadPlayTime()));
    breakDueRef.current = false;
    setBreakDue(false);
  }

  return { breakDue, finishBreak };
}
