import type { ReactNode } from 'react';

import { Button } from '../Button/Button';

export type TopBarProps = {
  title?: string;
  homeLabel?: string;
  onHome?: () => void;
  backLabel?: string;
  onBack?: () => void;
  end?: ReactNode;
};

export function TopBar({ title, homeLabel, onHome, backLabel, onBack, end }: TopBarProps) {
  return (
    <header className="mx-auto flex w-full max-w-[1200px] items-center gap-3 px-4 pt-4 md:px-8">
      {onBack && backLabel ? (
        <Button variant="secondary" icon="←" onClick={onBack}>
          {backLabel}
        </Button>
      ) : null}
      {onHome && homeLabel ? (
        <Button variant="secondary" icon="⌂" onClick={onHome}>
          {homeLabel}
        </Button>
      ) : null}
      {title ? (
        <h1 className="flex-1 truncate font-heading text-3xl md:text-4xl">{title}</h1>
      ) : (
        <div className="flex-1" />
      )}
      {end}
    </header>
  );
}
