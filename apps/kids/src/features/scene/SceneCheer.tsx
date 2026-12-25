import type { Cheer } from '@dreamylearn/lesson-schema';
import type { ReactNode } from 'react';

import type { PictureUrl } from './use-lesson-scene';

type SceneCheerProps = {
  cheer: Cheer;
  pictureUrl: PictureUrl;
  /** Friends that move at the same time; they count for the limit. */
  movingFriends?: number;
};

/** More at once makes old tablets stutter. */
const MAX_MOVING_PARTS = 30;

const PETAL_COLORS = ['#e6b3b8', '#8fb381', '#f4e3bd', '#c7b7dc'];
const LEAF_COLORS = ['#86aa76', '#c9a874', '#d9b28a'];
const CROSSING_ROWS = [
  { top: 4, width: 9 },
  { top: 12, width: 6 },
  { top: 19, width: 8 },
  { top: 66, width: 7 },
  { top: 74, width: 10 },
  { top: 82, width: 6 },
];

/** What comes by after a right answer. Places follow a formula, not chance, so pictures of it repeat. */
export function SceneCheer({ cheer, pictureUrl, movingFriends = 0 }: SceneCheerProps) {
  const { crossing } = cheer;
  const free = MAX_MOVING_PARTS - movingFriends - (crossing ? CROSSING_ROWS.length : 0);
  return (
    <div
      data-cheer={cheer.kind}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"
    >
      {crossing
        ? CROSSING_ROWS.map(({ top, width }, index) => (
            <img
              key={top}
              src={pictureUrl(crossing)}
              alt=""
              className="absolute left-0 animate-cheer-cross"
              style={{
                top: `${top}%`,
                width: `max(${width}cqw, 54px)`,
                animationDelay: `${index * 0.14}s`,
              }}
            />
          ))
        : null}
      {cheer.kind === 'petals' ? <Falling count={Math.min(22, free)} part={petal} /> : null}
      {cheer.kind === 'leaves' ? <Falling count={Math.min(22, free)} part={leaf} /> : null}
      {cheer.kind === 'bubbles' ? <Bubbles count={Math.min(18, free)} /> : null}
      {cheer.kind === 'stars' ? <Stars count={Math.min(18, free)} /> : null}
    </div>
  );
}

const petal = (index: number) => (
  <path d="M10 0Q24 14 10 28-4 14 10 0z" fill={PETAL_COLORS[index % PETAL_COLORS.length]} />
);

const leaf = (index: number) => (
  <>
    <path d="M10 1Q21 9 10 23-1 9 10 1z" fill={LEAF_COLORS[index % LEAF_COLORS.length]} />
    <path d="M10 6V28" stroke="#7d6a4c" strokeOpacity=".6" strokeLinecap="round" />
  </>
);

type FallingProps = { count: number; part: (index: number) => ReactNode };

function Falling({ count, part }: FallingProps) {
  return Array.from({ length: count }, (_, index) => (
    <svg
      key={index}
      viewBox="0 0 20 28"
      className="absolute top-0 animate-cheer-fall"
      style={{
        left: `${(index * 37 + 4) % 97}%`,
        width: 15 + (index % 3) * 6,
        animationDelay: `${((index * 7) % 11) / 10}s`,
      }}
    >
      {part(index)}
    </svg>
  ));
}

type CountProps = { count: number };

function Bubbles({ count }: CountProps) {
  return Array.from({ length: count }, (_, index) => (
    <svg
      key={index}
      viewBox="0 0 20 20"
      className="absolute top-[92%] animate-cheer-rise"
      style={{
        left: `${(index * 41 + 3) % 98}%`,
        width: 14 + (index % 4) * 8,
        animationDelay: `${((index * 5) % 13) / 10}s`,
      }}
    >
      <circle
        cx="10"
        cy="10"
        r="8.6"
        fill="#fff"
        fillOpacity=".3"
        stroke="#fff"
        strokeWidth="1.3"
      />
      <circle cx="7" cy="7" r="2" fill="#fff" />
    </svg>
  ));
}

/** Each appears and fades once in its place: nothing flashes. */
function Stars({ count }: CountProps) {
  return Array.from({ length: count }, (_, index) => (
    <svg
      key={index}
      viewBox="0 0 24 24"
      className="absolute animate-cheer-shine"
      style={{
        left: `${(index * 37 + 4) % 95}%`,
        top: `${(index * 29 + 5) % 82}%`,
        width: 16 + (index % 3) * 7,
        animationDelay: `${((index * 7) % 18) / 10}s`,
      }}
    >
      <path
        d="M12 1.5Q13.2 10.8 22.5 12 13.2 13.2 12 22.5 10.8 13.2 1.5 12 10.8 10.8 12 1.5z"
        fill="#f4e3a8"
        stroke="#d3b565"
        strokeLinejoin="round"
      />
    </svg>
  ));
}
