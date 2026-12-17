import type { ReactNode } from 'react';

export type IslandId = 'language' | 'math' | 'science' | 'logic' | 'stories';

export type IslandCardProps = {
  name: string;
  island: IslandId;
  stars?: number;
  starsLabel?: string;
  comingSoon?: boolean;
  comingSoonLabel?: string;
  onOpen?: () => void;
  art?: ReactNode;
};

const ISLAND_EDGE_CLASSES = {
  language: 'border-l-island-language',
  math: 'border-l-island-math',
  science: 'border-l-island-science',
  logic: 'border-l-island-logic',
  stories: 'border-l-island-stories',
} as const;

export function IslandCard({
  name,
  island,
  stars,
  starsLabel,
  comingSoon = false,
  comingSoonLabel,
  onOpen,
  art,
}: IslandCardProps) {
  const className = `flex min-h-24 w-full items-center gap-4 rounded-[var(--radius-card)] border-l-8 bg-card p-4 text-left shadow-soft ${ISLAND_EDGE_CLASSES[island]}`;

  if (comingSoon) {
    return (
      <div className={className}>
        {art}
        <span className="font-heading text-2xl">{name}</span>
        <span className="flex items-center gap-2 text-ink-soft">
          <span aria-hidden="true">🌱</span>
          {comingSoonLabel}
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={starsLabel ? `${name}, ${starsLabel}` : undefined}
      className={`${className} focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`}
    >
      {art}
      <span className="font-heading text-2xl">{name}</span>
      {stars !== undefined ? (
        <span className="flex items-center gap-1">
          <span aria-hidden="true" className="text-reward">
            ★
          </span>
          <span>{stars}</span>
        </span>
      ) : null}
    </button>
  );
}
