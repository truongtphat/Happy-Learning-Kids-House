import type { Cheer } from '@dreamylearn/lesson-schema';

import type { PictureUrl } from './use-lesson-scene';

type SceneCheerProps = { cheer: Cheer; pictureUrl: PictureUrl };

const PETAL_COLORS = ['#e6b3b8', '#8fb381', '#f4e3bd', '#c7b7dc'];
const CROSSING_ROWS = [
  { top: 4, width: 9 },
  { top: 12, width: 6 },
  { top: 19, width: 8 },
  { top: 66, width: 7 },
  { top: 74, width: 10 },
  { top: 82, width: 6 },
];

/** What comes by after a right answer. Places follow a formula, not chance, so pictures of it repeat. */
export function SceneCheer({ cheer, pictureUrl }: SceneCheerProps) {
  const { crossing } = cheer;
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
      {cheer.kind === 'petals' ? <Petals /> : null}
      {cheer.kind === 'bubbles' ? <Bubbles /> : null}
    </div>
  );
}

function Petals() {
  return Array.from({ length: 22 }, (_, index) => (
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
      <path d="M10 0Q24 14 10 28-4 14 10 0z" fill={PETAL_COLORS[index % PETAL_COLORS.length]} />
    </svg>
  ));
}

function Bubbles() {
  return Array.from({ length: 18 }, (_, index) => (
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
