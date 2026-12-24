import type { Catalog, IslandId } from '@dreamylearn/lesson-schema';
import {
  type CSSProperties,
  type FocusEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';

import { WORLD_MAP_ART } from '../../shared/ui/art';
import { ArtImage } from '../../shared/ui/ArtImage';
import { NunuPicture } from '../../shared/ui/NunuPicture';
import type { LessonProgress } from '../progress';
import { MAP_PLACES, type MapPlaceId } from './island-places';
import { islandStars } from './island-stars';
import { IslandMarker } from './IslandMarker';

export type WorldMapProps = {
  catalog?: Catalog;
  progress: Record<string, LessonProgress>;
  /** The stars of the child's own path; left out when they have none. */
  myPathStars?: number;
  currentPlaceId?: MapPlaceId;
  onOpen: (islandId: IslandId) => void;
  onOpenPath: () => void;
  /** Left out while the Art corner is not open for this child. */
  onOpenArt?: () => void;
};

export function WorldMap({
  catalog,
  progress,
  myPathStars,
  currentPlaceId,
  onOpen,
  onOpenPath,
  onOpenArt,
}: WorldMapProps) {
  const { t } = useTranslation();
  const scroller = useRef<HTMLDivElement>(null);
  const [soonIslandId, setSoonIslandId] = useState<IslandId>();
  const nunuPlace = currentPlaceId ? MAP_PLACES[currentPlaceId].nunu : undefined;
  const soonPlace = soonIslandId ? MAP_PLACES[soonIslandId] : undefined;

  useLayoutEffect(() => {
    if (currentPlaceId) centerOn(scroller.current, currentPlaceId, 'instant');
  }, [currentPlaceId]);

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

  // By keyboard: browsers leave a place that is already partly visible cut off.
  const showOnFocus = (event: FocusEvent<HTMLElement>, id: MapPlaceId) => {
    if (event.target.matches(':focus-visible')) centerOn(scroller.current, id, 'instant');
  };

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
        {nunuPlace ? (
          <div
            className="pointer-events-none absolute w-[7.5%]"
            style={{ left: `${nunuPlace.left}%`, top: `${nunuPlace.top}%` }}
          >
            <NunuPicture pose="point" label="" className="h-auto w-full" />
          </div>
        ) : null}
        {catalog ? (
          <ul>
            {myPathStars !== undefined ? (
              <li
                className="absolute"
                style={placeStyle('path')}
                onFocus={(event) => showOnFocus(event, 'path')}
              >
                <IslandMarker
                  name={t('map.myPath')}
                  stars={myPathStars}
                  current={currentPlaceId === 'path'}
                  compact
                  onPress={onOpenPath}
                />
              </li>
            ) : null}
            {catalog.islands.map((island) => {
              const { id } = island;
              const live = island.status === 'live';
              return (
                <li
                  key={id}
                  className="absolute"
                  style={placeStyle(id)}
                  onFocus={(event) => showOnFocus(event, id)}
                >
                  <IslandMarker
                    name={t(`islands.${id}`)}
                    stars={live ? islandStars(island, progress) : undefined}
                    current={id === currentPlaceId}
                    onPress={() => (live ? onOpen(id) : showSoon(id))}
                  />
                </li>
              );
            })}
            {onOpenArt ? (
              <li
                className="absolute"
                style={placeStyle('art')}
                onFocus={(event) => showOnFocus(event, 'art')}
              >
                <img
                  src="/art/art-raft-v1.svg"
                  alt=""
                  className="pointer-events-none absolute inset-x-0 bottom-[18%] mx-auto h-[92%]"
                />
                <div className="relative h-full">
                  <IslandMarker name={t('map.art')} noStars compact onPress={onOpenArt} />
                </div>
              </li>
            ) : null}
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

function placeStyle(id: MapPlaceId): CSSProperties {
  const { left, top, width, height } = MAP_PLACES[id];
  return { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` };
}

function centerOn(scroller: HTMLElement | null, placeId: MapPlaceId, behavior: ScrollBehavior) {
  if (!scroller) return;
  const { left, width } = MAP_PLACES[placeId];
  const middle = (scroller.scrollWidth * (left + width / 2)) / 100;
  scroller.scrollTo({ left: middle - scroller.clientWidth / 2, behavior });
}
