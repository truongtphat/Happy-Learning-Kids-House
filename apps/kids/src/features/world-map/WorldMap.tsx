import type { Catalog, IslandId } from '@dreamylearn/lesson-schema';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { WORLD_MAP_ART } from '../../shared/ui/art';
import { ArtImage } from '../../shared/ui/ArtImage';
import { NunuPicture } from '../../shared/ui/NunuPicture';
import type { LessonProgress } from '../progress';
import { ISLAND_PLACES } from './island-places';
import { islandStars } from './island-stars';
import { IslandMarker } from './IslandMarker';

export type WorldMapProps = {
  catalog?: Catalog;
  progress: Record<string, LessonProgress>;
  currentIslandId?: IslandId;
  onOpen: (islandId: IslandId) => void;
};

export function WorldMap({ catalog, progress, currentIslandId, onOpen }: WorldMapProps) {
  const { t } = useTranslation();
  const scroller = useRef<HTMLDivElement>(null);
  const [soonIslandId, setSoonIslandId] = useState<IslandId>();
  const soonPlace = soonIslandId ? ISLAND_PLACES[soonIslandId] : undefined;

  useLayoutEffect(() => {
    if (currentIslandId) centerOn(scroller.current, currentIslandId, 'instant');
  }, [currentIslandId]);

  useEffect(() => {
    if (!soonIslandId) return;
    const close = () => setSoonIslandId(undefined);
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    // Any tap closes the message; a tap on an island that is not open yet then shows its own.
    document.addEventListener('click', close, { capture: true });
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('click', close, { capture: true });
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [soonIslandId]);

  const showSoon = (islandId: IslandId) => {
    setSoonIslandId(islandId);
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    centerOn(scroller.current, islandId, calm ? 'instant' : 'smooth');
  };

  return (
    <div
      ref={scroller}
      className="h-full overflow-x-auto overflow-y-hidden overscroll-x-contain [container-type:size] [scrollbar-width:none]"
    >
      {/* Fills the window; on a very flat one it stops growing, so no island is cut off.
          What does not fit is taken mostly from the sky. */}
      <div className="relative top-[72%] mx-auto aspect-video w-[min(max(100cqw,177.8cqh),231cqh)] -translate-y-[72%]">
        <ArtImage
          art={WORLD_MAP_ART}
          alt=""
          sizes="max(100vw, 150vh)"
          priority
          className="h-full w-full max-w-none"
        />
        {/* Before the islands, so their labels stay readable on very small maps. */}
        {currentIslandId ? (
          <div
            className="pointer-events-none absolute w-[7.5%]"
            style={{
              left: `${ISLAND_PLACES[currentIslandId].nunu.left}%`,
              top: `${ISLAND_PLACES[currentIslandId].nunu.top}%`,
            }}
          >
            <NunuPicture pose="point" label="" className="h-auto w-full" />
          </div>
        ) : null}
        {catalog ? (
          <ul>
            {catalog.islands.map((island) => {
              const { id } = island;
              const { left, top, width, height } = ISLAND_PLACES[id];
              const live = island.status === 'live';
              return (
                <li
                  key={id}
                  // By keyboard: browsers leave an island that is already partly visible cut off.
                  onFocus={({ target }) => {
                    if (target.matches(':focus-visible')) centerOn(scroller.current, id, 'instant');
                  }}
                  className="absolute"
                  style={{
                    left: `${left}%`,
                    top: `${top}%`,
                    width: `${width}%`,
                    height: `${height}%`,
                  }}
                >
                  <IslandMarker
                    name={t(`islands.${id}`)}
                    stars={live ? islandStars(island, progress) : undefined}
                    current={id === currentIslandId}
                    onPress={() => (live ? onOpen(id) : showSoon(id))}
                  />
                </li>
              );
            })}
          </ul>
        ) : null}
        {/* Always present, so a screen reader announces the message when it appears. */}
        <div
          role="status"
          className="pointer-events-none absolute z-10 flex w-72 -translate-x-1/2 -translate-y-full justify-center"
          style={
            soonPlace
              ? {
                  // Half of its own width (w-72) from the edges, so it is never cut off.
                  left: `clamp(9rem, ${soonPlace.left + soonPlace.width / 2}%, 100% - 9rem)`,
                  top: `calc(${soonPlace.top + soonPlace.height}% - 4.5rem)`,
                }
              : undefined
          }
        >
          {soonPlace ? (
            <p className="relative rounded-[22px] bg-card px-5 py-3 text-center text-xl font-bold leading-snug shadow-soft">
              {t('map.soonMessage')}
              <span
                aria-hidden="true"
                className="absolute -bottom-2 left-1/2 size-4 -translate-x-1/2 rotate-45 bg-card"
              />
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function centerOn(scroller: HTMLElement | null, islandId: IslandId, behavior: ScrollBehavior) {
  if (!scroller) return;
  const { left, width } = ISLAND_PLACES[islandId];
  const middle = (scroller.scrollWidth * (left + width / 2)) / 100;
  scroller.scrollTo({ left: middle - scroller.clientWidth / 2, behavior });
}
