export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'compact' | 'sm' | 'md' | 'lg';

const BASE_CLASSES =
  'inline-flex min-w-14 items-center justify-center gap-2 rounded-[var(--radius-button)] font-heading font-semibold ' +
  'transition-transform active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary ' +
  'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-soft';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white shadow-soft',
  secondary: 'border-2 border-primary bg-card text-primary',
  ghost: 'bg-transparent text-ink',
};

// 56 px and 64 px: child-sized tap targets (see docs/02-brand/ux-ui-guidelines.md §3).
// sm is only for the grown-ups' screens, compact only for the Studio.
const SIZE_CLASSES: Record<ButtonSize, string> = {
  compact: 'min-h-11 px-4 text-base',
  sm: 'min-h-12 px-6 text-lg',
  md: 'min-h-14 px-6 text-xl',
  lg: 'min-h-16 px-6 text-2xl',
};

/** Also for links that should look like a button. */
export function buttonClasses(variant: ButtonVariant, size: ButtonSize): string {
  return `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]}`;
}
