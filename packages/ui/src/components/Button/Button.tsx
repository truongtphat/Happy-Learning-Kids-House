import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
};

const BASE_CLASSES =
  'inline-flex min-w-14 items-center justify-center gap-2 rounded-[var(--radius-button)] px-6 font-heading font-semibold ' +
  'transition-transform active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary ' +
  'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-soft';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white shadow-soft',
  secondary: 'border-2 border-primary bg-card text-primary',
  ghost: 'bg-transparent text-ink',
};

// 56 px and 64 px: child-sized tap targets (see docs/02-brand/ux-ui-guidelines.md §3).
// sm is only for the grown-ups' screens.
const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-12 text-lg',
  md: 'min-h-14 text-xl',
  lg: 'min-h-16 text-2xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      {children}
    </button>
  );
}
