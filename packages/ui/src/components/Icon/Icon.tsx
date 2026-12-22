import { ICON_PATHS, type IconName } from './icon-paths';

export type IconProps = {
  name: IconName;
  /** Pixels, or a CSS length such as '1em' to follow the text size. */
  size?: number | string;
  className?: string;
};

/** Decorative: the text or label next to it carries the meaning. */
export function Icon({ name, size = 24, className = '' }: IconProps) {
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
      {ICON_PATHS[name]}
    </svg>
  );
}
