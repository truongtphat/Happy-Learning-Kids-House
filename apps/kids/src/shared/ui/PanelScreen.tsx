import { ScreenFrame, TopBar } from '@dreamylearn/ui';
import type { ReactNode } from 'react';

export type PanelScreenProps = {
  title: string;
  backLabel: string;
  onBack: () => void;
  children: ReactNode;
};

/** One centered panel for a grown-up: smaller text than on the children's screens. */
export function PanelScreen({ title, backLabel, onBack, children }: PanelScreenProps) {
  return (
    <ScreenFrame topBar={<TopBar backLabel={backLabel} onBack={onBack} />}>
      <section className="m-auto flex w-full max-w-md flex-col gap-5 rounded-3xl border border-border bg-card p-6 text-lg sm:p-8">
        <h1 className="font-heading text-3xl font-semibold leading-tight">{title}</h1>
        {children}
      </section>
    </ScreenFrame>
  );
}
