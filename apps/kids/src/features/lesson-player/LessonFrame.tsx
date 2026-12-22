import type { ReactNode } from 'react';

import type { NunuPose } from '../../shared/ui/nunu';
import { NunuPicture } from '../../shared/ui/NunuPicture';

export type LessonFrameProps = {
  banner?: ReactNode;
  topBar: ReactNode;
  nunu: { pose: NunuPose; label: string; happy: boolean };
  question: ReactNode;
  children: ReactNode;
  bottomBar: ReactNode;
};

/**
 * Fills the window exactly, so the answers and the bottom bar are never below its edge.
 * The activity area is a size container: activities scale with the space they really have.
 */
export function LessonFrame({
  banner,
  topBar,
  nunu,
  question,
  children,
  bottomBar,
}: LessonFrameProps) {
  return (
    <main className="flex h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col bg-paper">
      {banner}
      <div className="flex items-center gap-2 px-3 pb-1 pt-4 md:gap-4 md:px-5 short:pt-2">
        {topBar}
      </div>
      <div className="mx-auto grid min-h-0 w-full max-w-[1140px] flex-1 grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-x-5 px-4 lg:gap-x-9 lg:px-7">
        <NunuPicture
          pose={nunu.pose}
          label={nunu.label}
          className={`h-32 w-20 self-end object-bottom md:h-48 md:w-32 lg:row-span-2 lg:h-[min(24rem,80%)] lg:w-60 lg:self-center short:h-24 short:w-16 lg:short:h-72 lg:short:w-48 ${
            nunu.happy ? 'animate-hop motion-reduce:animate-none' : ''
          }`}
        />
        <div className="self-end pt-1 lg:self-start lg:pt-4 lg:short:pt-1">{question}</div>
        <div
          data-activity-area
          className="col-span-2 min-h-0 overflow-y-auto [container-type:size] lg:col-span-1 lg:col-start-2"
        >
          <div className="flex min-h-full flex-col justify-center px-2 py-3">{children}</div>
        </div>
      </div>
      {bottomBar}
    </main>
  );
}
