import { buttonClasses } from '@dreamylearn/ui';
import type { ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';

type LinkButtonProps = LinkProps & { variant?: 'primary' | 'secondary'; children: ReactNode };

export function LinkButton({ variant = 'secondary', children, ...rest }: LinkButtonProps) {
  return (
    <Link className={buttonClasses(variant, 'compact')} {...rest}>
      {children}
    </Link>
  );
}
