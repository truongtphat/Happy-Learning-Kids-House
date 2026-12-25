import { type RefObject, useEffect } from 'react';

import { sendToStudio } from './studio-window';

export const PREVIEW_LAYOUT_MESSAGE = 'preview-layout';

/** What the Studio needs to put its handles in the right place. */
const PARTS = {
  playArea: '[data-play-area]',
  card: '[data-card-face]',
  nunu: '[data-nunu]',
} as const;

function measure(part: Element) {
  const { x, y, width, height } = part.getBoundingClientRect();
  return { x, y, width, height };
}

/** Tells the Studio where things are, now and after each change. */
export function useReportLayout(frame: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const parts = Object.entries(PARTS).map(
      ([name, selector]) => [name, frame.current?.querySelector(selector)] as const,
    );
    let lastSent = '';
    const report = () => {
      const layout = Object.fromEntries(
        parts.flatMap(([name, part]) => (part ? [[name, measure(part)]] : [])),
      );
      const next = JSON.stringify(layout);
      if (next === lastSent) return;
      lastSent = next;
      sendToStudio({ type: PREVIEW_LAYOUT_MESSAGE, ...layout });
    };

    report();
    const sizes = new ResizeObserver(report);
    // The card can move without changing its size; its place is a style of the play area.
    const places = new MutationObserver(report);
    for (const [name, part] of parts) {
      if (!part) continue;
      sizes.observe(part);
      if (name === 'playArea')
        places.observe(part, { attributes: true, attributeFilter: ['style'] });
    }
    return () => {
      sizes.disconnect();
      places.disconnect();
    };
  }, [frame]);
}
