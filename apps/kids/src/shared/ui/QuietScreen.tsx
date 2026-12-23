import { WORLD_MAP_ART } from './art';
import { ArtImage } from './ArtImage';
import { QuietCard, type QuietCardProps } from './QuietCard';

/** A whole screen for waiting and resting: the card over a pale map. */
export function QuietScreen(props: Omit<QuietCardProps, 'titleId'>) {
  return (
    <main className="relative isolate grid min-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] place-items-center p-4">
      <ArtImage
        art={WORLD_MAP_ART}
        alt=""
        sizes="100vw"
        className="absolute inset-0 -z-10 h-full w-full object-cover opacity-40"
      />
      <QuietCard {...props} />
    </main>
  );
}
