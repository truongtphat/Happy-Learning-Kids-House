import type { ReactNode } from 'react';

export type IconFrameProps = {
  name: string;
  /** Pixels, or a CSS length such as '1em' to follow the text size. */
  size?: number | string;
  className?: string;
  children: ReactNode;
};

export function IconFrame({ name, size = 24, className = '', children }: IconFrameProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-icon={name}
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}
