/** Lying down, the tip to the left. */
export function CrayonShape({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 40" aria-hidden="true" className={className}>
      <path d="M20 10L5 17q-3 3 0 6l15 7z" fill={color} />
      <rect x="19" y="7" width="60" height="26" fill={color} />
      <path d="M27 7v26M31 7v26" stroke="#fff" strokeOpacity=".55" strokeWidth="2" />
      <rect x="19" y="26" width="60" height="7" fill="#000" opacity=".12" />
    </svg>
  );
}
