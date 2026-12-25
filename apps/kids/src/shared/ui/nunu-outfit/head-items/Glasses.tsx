export function Glasses() {
  return (
    <>
      {[-52, 52].map((eye) => (
        <g key={eye} transform={`translate(${eye} 0)`}>
          <circle r="33" fill="#fff" fillOpacity=".14" stroke="#7d5f7f" strokeWidth="7" />
          <path
            d="M-21-8Q-17-19-7-22"
            fill="none"
            stroke="#fff"
            strokeOpacity=".75"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      ))}
      <path d="M-20-6Q0-18 20-6" fill="none" stroke="#7d5f7f" strokeWidth="7" />
    </>
  );
}
