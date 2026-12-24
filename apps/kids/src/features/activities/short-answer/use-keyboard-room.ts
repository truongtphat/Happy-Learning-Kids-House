import { useEffect } from 'react';

/** Less than this is a browser bar that came or went, not a keyboard. */
const MIN_KEYBOARD_PX = 120;
/** Below this, only the question, the field and the button have room. */
const TIGHT_PX = 380;

/**
 * The keyboard of a phone covers the page instead of making it smaller. While it is open, the
 * lesson takes the part that is still visible, so the question and the button stay in sight.
 */
export function useKeyboardRoom(): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const page = document.documentElement;

    function clear() {
      page.style.removeProperty('--visible-height');
      delete page.dataset.keyboard;
    }
    function arrange() {
      const { height, scale } = viewport!;
      const isZoomed = scale > 1.01;
      if (isZoomed || window.innerHeight - height < MIN_KEYBOARD_PX) return clear();
      page.style.setProperty('--visible-height', `${Math.round(height)}px`);
      page.dataset.keyboard = height < TIGHT_PX ? 'tight' : 'open';
      // iOS pushes the page up to show the field, which would hide the question.
      window.scrollTo(0, 0);
    }

    arrange();
    viewport.addEventListener('resize', arrange);
    return () => {
      viewport.removeEventListener('resize', arrange);
      clear();
    };
  }, []);
}
