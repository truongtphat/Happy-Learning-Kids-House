import { type RefObject, useLayoutEffect } from 'react';

/** Shares of Nunu's wanted height, tried from large to none until the whole lesson fits on the card. */
const NUNU_SHARES = [1, 0.8, 0.6, 0.45, 0.3, 0];
const NUNU_SHARE_OF_AREA = 0.36;

export type SceneLayoutRefs = {
  playArea: RefObject<HTMLElement | null>;
  card: RefObject<HTMLElement | null>;
};

const isFriend = (node: Node) => node instanceof HTMLElement && node.dataset.friend !== undefined;

/**
 * The card has priority: it takes the height the lesson needs and Nunu gets the rest.
 * Activities scale with their container, so its height is set first and the card is drawn around
 * the content afterwards. Runs before the browser paints.
 */
export function useSceneLayout({ playArea, card }: SceneLayoutRefs, activityId: string): void {
  useLayoutEffect(() => {
    const play = playArea.current;
    const slot = card.current;
    const area = slot?.querySelector<HTMLElement>('[data-activity-area]');
    const content = area?.firstElementChild;
    if (!play || !slot || !area || !content) return;

    const arrange = () => {
      const style = getComputedStyle(play);
      const isBeside = style.getPropertyValue('--nunu-beside').trim() === '1';
      const wanted = Math.min(
        play.clientHeight * NUNU_SHARE_OF_AREA,
        parseFloat(style.getPropertyValue('--nunu-max')) || 0,
      );
      for (const share of isBeside ? [0] : NUNU_SHARES) {
        play.style.setProperty('--nunu-strip', `${Math.round(wanted * share)}px`);
        if (area.scrollHeight <= area.clientHeight) break;
      }
      const needed = area.offsetTop + content.getBoundingClientRect().height;
      const cardHeight = Math.min(needed, slot.clientHeight);
      const free = slot.clientHeight - cardHeight;
      const cardBottom = slot.offsetTop + cardHeight;
      play.style.setProperty('--card-height', `${cardHeight}px`);
      play.style.setProperty('--card-shift', `${isBeside ? free / 2 : 0}px`);
      play.style.setProperty('--nunu-room', `${play.clientHeight - cardBottom}px`);
      for (const friend of play.querySelectorAll<HTMLElement>('[data-friend]')) {
        const isCovered = !isBeside && friend.offsetTop < cardBottom;
        friend.style.visibility = isCovered ? 'hidden' : '';
      }
    };

    arrange();
    const observer = new ResizeObserver(arrange);
    observer.observe(play);
    observer.observe(content);
    // The friends arrive after the first question is already shown.
    const arrival = new MutationObserver((changes) => {
      if (changes.some(({ addedNodes }) => [...addedNodes].some(isFriend))) arrange();
    });
    arrival.observe(play, { childList: true });
    return () => {
      observer.disconnect();
      arrival.disconnect();
    };
  }, [playArea, card, activityId]);
}
