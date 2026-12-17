export function ArtPlaceholder({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`rounded-[var(--radius-card)] bg-surface-muted ${className}`}
    />
  );
}
