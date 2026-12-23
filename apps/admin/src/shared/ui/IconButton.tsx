import type { ButtonHTMLAttributes, ReactNode } from 'react';

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  label: string;
  icon: ReactNode;
};

/** For well-known actions in tight rows; the label is the accessible name and the tooltip. */
export function IconButton({ label, icon, className = '', ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-grid size-11 shrink-0 place-items-center rounded-xl hover:bg-surface-muted focus-visible:outline-3 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-35 ${className}`}
      {...rest}
    >
      {icon}
    </button>
  );
}
