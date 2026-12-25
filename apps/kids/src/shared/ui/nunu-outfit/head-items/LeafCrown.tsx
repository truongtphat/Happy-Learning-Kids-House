import { Blossom } from './Blossom';

const LEAVES = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const BLOSSOMS = [
  { place: -3, color: '#e6b3b8' },
  { place: 0, color: '#f4ead2' },
  { place: 3, color: '#e6b3b8' },
];

const crownX = (place: number) => place * 19;
const crownY = (place: number) => place * place * 1.7 - 52;

export function LeafCrown() {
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
        <Blossom key={place} x={crownX(place)} y={crownY(place)} color={color} />
      ))}
    </>
  );
}
