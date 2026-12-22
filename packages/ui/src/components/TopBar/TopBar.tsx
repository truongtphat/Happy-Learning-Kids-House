import type { ReactNode } from 'react';

import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';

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
    <header className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-3 px-4 pt-4 md:px-8">
      {onBack && backLabel ? (
        <Button
          variant="secondary"
          icon={<Icon name="back" />}
          className="whitespace-nowrap"
          onClick={onBack}
        >
          {backLabel}
        </Button>
      ) : null}
      {onHome && homeLabel ? (
        <Button
          variant="secondary"
          icon={<Icon name="map" />}
          className="whitespace-nowrap"
          onClick={onHome}
        >
          {homeLabel}
        </Button>
      ) : null}
      {/* basis-48: on narrow phones the title wraps to its own line instead of being cut off */}
      {title ? (
        <h1 className="flex-1 basis-48 break-words font-heading text-3xl md:text-4xl">{title}</h1>
      ) : (
        <div className="flex-1" />
      )}
      {end}
    </header>
  );
}
