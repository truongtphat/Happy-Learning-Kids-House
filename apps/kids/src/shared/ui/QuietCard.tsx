import type { ReactNode } from 'react';

import type { DrawnPose } from './nunu';
import { NunuPicture } from './NunuPicture';

export type QuietCardProps = {
  pose: DrawnPose;
  nunuLabel: string;
  title: string;
  /** Names a dialog; the title is then a part of the screen behind it. */
  titleId?: string;
  message?: string;
  children: ReactNode;
};

/** Nunu, a few calm words and at most one main button. */
export function QuietCard({ pose, nunuLabel, title, titleId, message, children }: QuietCardProps) {
  const Title = titleId ? 'h2' : 'h1';
  return (
    <div className="flex w-full max-w-xl flex-col items-center">
      <NunuPicture
        pose={pose}
        label={nunuLabel}
        className="z-10 -mb-5 h-[clamp(8rem,34dvh,18rem)] w-auto max-w-full"
      />
      <div className="flex w-full flex-col items-center gap-4 rounded-[36px] bg-card px-6 pb-8 pt-9 text-center shadow-soft sm:px-10 short:gap-3 short:pb-6 short:pt-7">
        <Title
          id={titleId}
          className="text-balance font-heading text-3xl font-semibold leading-tight md:text-4xl"
        >
          {title}
        </Title>
        {message ? <p className="text-balance text-xl md:text-2xl">{message}</p> : null}
        {children}
      </div>
    </div>
  );
}
