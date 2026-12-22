import type { ReactNode } from 'react';

import { Icon } from '../Icon/Icon';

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
          <Icon name="sprout" />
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
      {/* The space keeps the visible text "Math 3", which the label must contain (WCAG 2.5.3). */}
      <span className="font-heading text-2xl">{name}</span>{' '}
      {stars !== undefined ? (
        <span className="flex items-center gap-1">
          <Icon name="star" className="text-reward" />
          <span>{stars}</span>
        </span>
      ) : null}
    </button>
  );
}
