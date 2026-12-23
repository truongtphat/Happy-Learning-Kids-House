import type { ReactNode } from 'react';

type PanelColumnsProps = { left: ReactNode; right: ReactNode };

/** Two independent stacks, so a short panel leaves no hole next to a tall one. */
export function PanelColumns({ left, right }: PanelColumnsProps) {
  return (
    <div className="grid items-start gap-5 min-[900px]:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-5">{left}</div>
      <div className="flex min-w-0 flex-col gap-5">{right}</div>
    </div>
  );
}
