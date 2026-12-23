import type { Outfit } from '@dreamylearn/lesson-schema';

import type { NunuEyes } from '../nunu';

type HeadItemProps = { item: Outfit['head']; eyes: NunuEyes; width: number; height: number };

/** The items are drawn for this distance between the eyes, with 0,0 in their middle. */
const DRAWN_EYE_DISTANCE = 104;
const ITEMS = { 'leaf-crown': LeafCrown, 'diving-mask': DivingMask } as const;

export function HeadItem({ item, eyes, width, height }: HeadItemProps) {
  if (item === 'none') return null;
  const Item = ITEMS[item];
  const scale = eyes.distance / DRAWN_EYE_DISTANCE;
  return (
    <svg
      data-head-item={item}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMax meet"
      className="absolute inset-0 size-full overflow-visible"
    >
      <g transform={`translate(${eyes.x} ${eyes.y}) rotate(${eyes.tilt}) scale(${scale})`}>
        <Item />
      </g>
    </svg>
  );
}

const LEAVES = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const BLOSSOMS = [
  { place: -3, color: '#e6b3b8' },
  { place: 0, color: '#f4ead2' },
  { place: 3, color: '#e6b3b8' },
];
const PETAL_TURNS = [0, 72, 144, 216, 288];

const crownX = (place: number) => place * 19;
const crownY = (place: number) => place * place * 1.7 - 52;

function LeafCrown() {
  return (
    <>
      {LEAVES.map((place) => {
        const isOdd = place % 2 !== 0;
        return (
          <path
            key={place}
            d="M0 0Q-15-15 0-34 15-15 0 0z"
            transform={`translate(${crownX(place)} ${crownY(place) + 8}) rotate(${place * 17 + (isOdd ? 26 : -20)})`}
            fill={isOdd ? '#86aa76' : '#6f9665'}
            stroke="#587d51"
            strokeWidth="2.5"
          />
        );
      })}
      {BLOSSOMS.map(({ place, color }) => (
        <g key={place} transform={`translate(${crownX(place)} ${crownY(place)})`}>
          {PETAL_TURNS.map((turn) => (
            <circle
              key={turn}
              cy="-8"
              r="7"
              fill={color}
              stroke="#c99a9b"
              transform={`rotate(${turn})`}
            />
          ))}
          <circle r="5" fill="#dcb75f" />
        </g>
      ))}
    </>
  );
}

function DivingMask() {
  return (
    <>
      <path
        d="M-60-36H60Q92-36 92-4T58 34Q32 36 20 14 0-4-20 14-32 36-58 34-92 28-92-4T-60-36z"
        fill="#d9f1f5"
        fillOpacity=".34"
        stroke="#4d87a0"
        strokeWidth="11"
        strokeLinejoin="round"
      />
      <path
        d="M-70-12q6-12 22-13M42-12q6-12 22-13"
        stroke="#fff"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
    </>
  );
}
