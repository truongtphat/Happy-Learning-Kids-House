import type { SceneFriend, ScenePlace } from '@dreamylearn/lesson-schema';
import type { CSSProperties } from 'react';

import type { PictureUrl } from './use-lesson-scene';

type SceneFriendsProps = {
  friends: readonly SceneFriend[];
  pictureUrl: PictureUrl;
  celebrating: boolean;
};

const MOVES: Record<SceneFriend['move'], string> = {
  none: '',
  hop: 'animate-friend-hop',
  swim: 'animate-friend-swim',
  crawl: 'animate-friend-crawl',
};

const placeVariables = (name: string, place: ScenePlace) => ({
  [`--${name}-x`]: `${place.x}%`,
  [`--${name}-bottom`]: `${place.bottom}%`,
  [`--${name}-width`]: `${place.width}%`,
});

export function SceneFriends({ friends, pictureUrl, celebrating }: SceneFriendsProps) {
  return friends.map((friend) => (
    <div
      key={friend.id}
      data-friend={friend.id}
      aria-hidden="true"
      className={`scene-friend ${friend.phonePlace ? '' : 'scene-friend-wide-only'}`}
      style={
        {
          ...placeVariables('wide', friend.place),
          ...(friend.phonePlace ? placeVariables('phone', friend.phonePlace) : {}),
        } as CSSProperties
      }
    >
      <div className={`motion-reduce:animate-none ${celebrating ? MOVES[friend.move] : ''}`}>
        <img
          key={friend.image}
          src={pictureUrl(friend.image)}
          alt=""
          draggable={false}
          onError={(event) => (event.currentTarget.hidden = true)}
          className="aspect-square w-full object-contain object-bottom"
          style={{ transform: `rotate(${friend.turn}deg) scaleX(${friend.flip ? -1 : 1})` }}
        />
      </div>
    </div>
  ));
}
