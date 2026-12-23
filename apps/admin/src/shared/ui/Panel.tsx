import { type ReactNode, useId } from 'react';

type PanelProps = { title?: string; className?: string; children: ReactNode };

export function Panel({ title, className = '', children }: PanelProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={`rounded-[var(--radius-card)] border border-border bg-card p-5 ${className}`}
    >
      {title ? (
        <h2 id={headingId} className="mb-3 font-heading text-xl font-semibold">
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}
