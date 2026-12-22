import { NunuPicture } from '../../shared/ui/NunuPicture';
import { type RewardSlug, STICKER_POSES } from './rewards';

export type StickerPictureProps = {
  slug: RewardSlug;
  /** A pale shadow until it is earned. */
  earned?: boolean;
  className?: string;
};

/** Decorative: the name of the sticker always stands next to it. */
export function StickerPicture({ slug, earned = true, className = '' }: StickerPictureProps) {
  return (
    <NunuPicture
      pose={STICKER_POSES[slug]}
      label=""
      className={`w-auto ${earned ? '-rotate-3 sticker-edge' : 'opacity-15 brightness-0'} ${className}`}
    />
  );
}
