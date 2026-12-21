import type { ReactNode } from 'react';

export type ScreenFrameProps = { topBar?: ReactNode; actionBar?: ReactNode; children: ReactNode };

export function ScreenFrame({ topBar, actionBar, children }: ScreenFrameProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      {topBar}
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-4 py-6 md:px-8">
        {children}
      </main>
      {actionBar ? (
        // Main action at the bottom: centered on phone, bottom-right on tablet and desktop (guidelines §3).
        // Sticky so it stays on screen when the content is taller than a small phone.
        <footer className="sticky bottom-0 mx-auto flex w-full max-w-[1200px] justify-center bg-paper px-4 pb-6 pt-3 md:justify-end md:px-8">
          {actionBar}
        </footer>
      ) : null}
    </div>
  );
}
