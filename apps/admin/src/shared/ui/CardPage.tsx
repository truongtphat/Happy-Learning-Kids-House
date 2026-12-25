import type { ReactNode } from 'react';

import { Panel } from './Panel';

/** A page outside the menu: one card in the middle. */
export function CardPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 p-4 sm:p-6">
      <Panel>
        <div className="mb-5 flex items-center gap-3">
          <img src="/icon-192.png" alt="" className="size-12 rounded-xl" />
          <h1 className="min-w-0 font-heading text-2xl font-semibold">{title}</h1>
        </div>
        {children}
      </Panel>
    </main>
  );
}
