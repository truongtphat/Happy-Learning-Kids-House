import type { ReactNode } from 'react';

export type PanelProps = {
  title?: string;
  titleId?: string;
  /** Makes the panel a named region for screen readers; needs a titleId. */
  region?: boolean;
  className?: string;
  children: ReactNode;
};

/** One topic of the parent area. */
export function Panel({ title, titleId, region = false, className = '', children }: PanelProps) {
  return (
    <section
      aria-labelledby={region ? titleId : undefined}
      className={`flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 sm:p-6 ${className}`}
    >
      {title ? (
        <h3 id={titleId} className="font-heading text-[1.35rem] font-semibold leading-tight">
          {title}
        </h3>
      ) : null}
      {children}
    </section>
  );
}
