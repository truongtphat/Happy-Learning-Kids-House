/** Small and at the side, because the top of the head belongs to the bird. */
export function PartyHat() {
  return (
    <g transform="translate(50 -42) rotate(20)">
      <path
        d="M-24 0L0-58 24 0Q0 9-24 0z"
        fill="#a9c3d6"
        stroke="#6b8aa3"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M-17-16Q0-9 17-16L12-29Q0-24-12-29z" fill="#e6b3b8" />
      <circle cy="-58" r="8" fill="#f0d592" stroke="#c2a35a" strokeWidth="2" />
      <path
        d="M-24 0Q0 9 24 0"
        fill="none"
        stroke="#f4ead2"
        strokeWidth="8"
        strokeLinecap="round"
      />
    </g>
  );
}
