const PETAL_TURNS = [0, 72, 144, 216, 288];

type BlossomProps = { x: number; y: number; color: string; outline?: string; size?: number };

export function Blossom({ x, y, color, outline = '#c99a9b', size = 1 }: BlossomProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {PETAL_TURNS.map((turn) => (
        <circle
          key={turn}
          cy="-8"
          r="7"
          fill={color}
          stroke={outline}
          transform={`rotate(${turn})`}
        />
      ))}
      <circle r="5" fill="#dcb75f" />
    </g>
  );
}
