/** A clear helmet around the face; its rim ends under the bird. */
export function AstronautVisor() {
  return (
    <>
      <path
        d="M0-59C74-59 106-34 106 24S82 114 0 114-106 82-106 24-74-59 0-59z"
        fill="#cfe3ee"
        fillOpacity=".2"
        stroke="#7f879c"
        strokeWidth="13"
      />
      <path
        d="M0-59C74-59 106-34 106 24S82 114 0 114-106 82-106 24-74-59 0-59z"
        fill="none"
        stroke="#e9e6ee"
        strokeWidth="8"
      />
      <path
        d="M-90 8Q-86-28-54-41M88 44Q84 72 62 87"
        fill="none"
        stroke="#fff"
        strokeOpacity=".8"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {[-106, 106].map((side) => (
        <g key={side}>
          <circle cx={side} cy="24" r="13" fill="#d9a077" stroke="#7f879c" strokeWidth="3" />
          <circle cx={side} cy="24" r="5" fill="#e9e6ee" />
        </g>
      ))}
    </>
  );
}
