import type { ReactNode } from 'react';

import { Button } from '../Button/Button';
import { Icon, type IconProps } from '../Icon/Icon';

export type TopBarProps = {
  title?: string;
  /** The only way back on the screen, always in the top-left corner. */
  backLabel?: string;
  backIcon?: IconProps['name'];
  onBack?: () => void;
  end?: ReactNode;
};

export function TopBar({ title, backLabel, backIcon = 'back', onBack, end }: TopBarProps) {
  return (
    <header className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-3 px-4 pt-4 md:px-8">
      {onBack && backLabel ? (
        <Button
          variant="secondary"
          icon={<Icon name={backIcon} />}
          className="whitespace-nowrap"
          onClick={onBack}
        >
          {backLabel}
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
