import type { ReactNode } from 'react';

type FieldProps = {
  label: string;
  hint?: string;
  /** One input or select, usually with the ADULT_INPUT classes. */
  children: ReactNode;
};

export function Field({ label, hint, children }: FieldProps) {
  return (
    <label className="flex flex-col gap-1.5">
      {label}
      {children}
      {hint ? <span className="text-base text-ink-soft">{hint}</span> : null}
    </label>
  );
}
