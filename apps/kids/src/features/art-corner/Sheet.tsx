import type { ReactNode } from 'react';

export function SheetGrid({ children }: { children: ReactNode }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(200px,44%),1fr))] gap-4">
      {children}
    </ul>
  );
}

type SheetButtonProps = { name: string; note?: string; onPress: () => void; children: ReactNode };

/** A sheet of paper with its name under it. */
export function SheetButton({ name, note, onPress, children }: SheetButtonProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="block w-full touch-manipulation rounded-lg text-left focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      <span className="block aspect-square overflow-hidden rounded-lg bg-card shadow-soft">
        {children}
      </span>
      <span className="block px-1 pt-2 font-heading text-xl font-semibold leading-tight">
        {name}
      </span>{' '}
      {note ? <span className="block px-1 text-xl text-ink-soft">{note}</span> : null}
    </button>
  );
}
