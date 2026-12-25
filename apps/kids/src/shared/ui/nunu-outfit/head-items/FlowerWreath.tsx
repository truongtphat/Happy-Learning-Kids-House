import { Blossom } from './Blossom';

const FLOWERS = [
  { place: -3, color: '#b9a5cf', outline: '#8f7cab' },
  { place: -2, color: '#f4ead2', outline: '#c9b88f' },
  { place: -1, color: '#dd9fa6', outline: '#b3767e' },
  { place: 0, color: '#b9a5cf', outline: '#8f7cab' },
  { place: 1, color: '#f4ead2', outline: '#c9b88f' },
  { place: 2, color: '#dd9fa6', outline: '#b3767e' },
  { place: 3, color: '#b9a5cf', outline: '#8f7cab' },
];
const LEAVES = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];

const x = (place: number) => place * 25;
const y = (place: number) => place * place * 2.6 - 47;

export function FlowerWreath() {
  return (
    <>
      <path d="M-78-22Q0-72 78-22" fill="none" stroke="#6f9665" strokeWidth="6" />
      {LEAVES.map((place) => (
        <path
          key={place}
          d="M0 4Q-9-7 0-20 9-7 0 4z"
          transform={`translate(${x(place)} ${y(place) + 4}) rotate(${place * 14 + 180})`}
          fill="#86aa76"
          stroke="#587d51"
          strokeWidth="2"
        />
      ))}
      {FLOWERS.map(({ place, color, outline }) => (
        <Blossom
          key={place}
          x={x(place)}
          y={y(place)}
          color={color}
          outline={outline}
          size={1.05}
        />
      ))}
    </>
  );
}
