import type { SceneDraft, SceneFriend } from '@dreamylearn/lesson-schema';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { coveredByCard, type SceneLayout, screenOf, toRect } from '../logic/geometry';
import { placeOn, type Screen } from '../logic/scene-ops';
import { FriendHandle, type HandleActions } from './FriendHandle';

type HandleLayerProps = HandleActions & {
  scene: SceneDraft;
  layout: SceneLayout;
  scale: number;
  selectedId: string | undefined;
  nameOf: (friend: SceneFriend) => string;
};

/** Handles over the frame, in the order of the friends. Nunu and the card have none. */
export function HandleLayer({
  scene,
  layout,
  scale,
  selectedId,
  nameOf,
  ...actions
}: HandleLayerProps) {
  const { t } = useTranslation();
  const layer = useRef<HTMLDivElement>(null);
  const { friends } = scene;
  const screen = screenOf(layout);
  const news = useNews(friends, screen, nameOf);

  // A removed friend takes the focus with it; the keyboard goes on from here.
  const count = friends.length;
  const lastCount = useRef(count);
  useEffect(() => {
    if (count < lastCount.current && document.activeElement === document.body)
      layer.current?.focus();
    lastCount.current = count;
  }, [count]);

  return (
    <div
      ref={layer}
      role="group"
      aria-label={t('scenes.canvas.friends')}
      tabIndex={-1}
      className="absolute inset-0 overflow-hidden rounded-xl focus-visible:outline-3 focus-visible:outline-primary"
      onPointerDown={() => actions.select(undefined)}
    >
      {friends.map((friend, index) => {
        const place = placeOn(friend, screen);
        if (!place) return null;
        return (
          <FriendHandle
            key={friend.id}
            friend={friend}
            place={place}
            label={t('scenes.canvas.friend', {
              name: nameOf(friend),
              number: index + 1,
              total: count,
            })}
            isSelected={friend.id === selectedId}
            covered={coveredByCard(toRect(place, layout.playArea), layout.card)}
            screen={screen}
            playArea={layout.playArea}
            scale={scale}
            {...actions}
          />
        );
      })}
      <p role="status" className="sr-only">
        {news}
      </p>
    </div>
  );
}

/** What changed, in words, for people who do not see the scene. */
function useNews(
  friends: readonly SceneFriend[],
  screen: Screen,
  nameOf: (friend: SceneFriend) => string,
): string {
  const { t } = useTranslation();
  const [last, setLast] = useState({ friends, screen, news: '' });
  if (last.friends === friends && last.screen === screen) return last.news;

  const news = describe();
  setLast({ friends, screen, news });
  return news;

  function describe(): string {
    if (last.screen !== screen) return '';
    const removed = last.friends.find(({ id }) => !friends.some((friend) => friend.id === id));
    if (removed) return t('scenes.canvas.removed', { name: nameOf(removed) });
    for (const [index, friend] of friends.entries()) {
      const before = last.friends.findIndex(({ id }) => id === friend.id);
      const old = last.friends[before];
      const place = placeOn(friend, screen);
      const oldPlace = old && placeOn(old, screen);
      const name = nameOf(friend);
      if (!oldPlace || !place) continue;
      if (place.width !== oldPlace.width)
        return t('scenes.canvas.sized', { name, width: place.width });
      if (place.x !== oldPlace.x || place.bottom !== oldPlace.bottom)
        return t('scenes.canvas.placed', { name, x: place.x, bottom: place.bottom });
      if (before < index)
        return t('scenes.canvas.ordered', { name, number: index + 1, total: friends.length });
    }
    return '';
  }
}
