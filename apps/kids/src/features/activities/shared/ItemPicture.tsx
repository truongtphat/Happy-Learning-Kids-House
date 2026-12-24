import type { Item } from '@dreamylearn/lesson-schema';

export type ItemPictureSize = 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type ItemPictureProps = {
  item: Item;
  assetUrl: (file: string) => string;
  size?: ItemPictureSize;
};

// cqw/cqh: share of the activity area (LessonFrame), so pictures fit any phone, tablet or preview.
const IMAGE_SIZE: Record<ItemPictureSize, string> = {
  // Beside its word, or above it in a low tile.
  xxs: 'size-[clamp(1.75rem,min(9cqw,9cqh),4.5rem)] sideways-phone:size-6.5',
  // As `sm`, but low enough for two rows on a phone held sideways.
  xs: 'size-[clamp(2.75rem,min(12cqw,13cqh),6rem)] sideways-phone:size-8',
  sm: 'size-[clamp(2.75rem,min(12cqw,13cqh),6rem)]',
  md: 'size-[clamp(3rem,min(21cqw,16cqh),7.5rem)]',
  lg: 'size-[clamp(3.5rem,min(22cqw,24cqh),11rem)]',
  xl: 'size-[clamp(3.5rem,min(36cqw,34cqh),14rem)]',
};
const SYMBOL_SIZE: Record<ItemPictureSize, string> = {
  xxs: 'text-[clamp(1.5rem,min(7cqw,7cqh),3.5rem)] sideways-phone:text-[1.375rem]',
  xs: 'text-[clamp(1.75rem,min(8cqw,9cqh),4rem)] sideways-phone:text-[1.625rem]',
  sm: 'text-[clamp(1.75rem,min(8cqw,9cqh),4rem)]',
  md: 'text-[clamp(2.25rem,min(10cqw,11cqh),5rem)]',
  lg: 'text-[clamp(2.75rem,min(14cqw,16cqh),7rem)]',
  xl: 'text-[clamp(2.75rem,min(20cqw,20cqh),8rem)]',
};
// A group to count, such as 🦆🦆🦆🦆: smaller, and it wraps (⭐ and • never do so by themselves).
const GROUP_SIZE: Record<ItemPictureSize, string> = {
  xxs: 'text-[1.25rem]',
  xs: 'text-[clamp(1.25rem,min(5cqw,6cqh),3rem)]',
  sm: 'text-[clamp(1.25rem,min(5cqw,6cqh),3rem)]',
  md: 'text-[clamp(1.25rem,min(5.5cqw,7cqh),3.5rem)]',
  lg: 'text-[clamp(2.25rem,min(8cqw,11cqh),5rem)]',
  xl: 'text-[clamp(2.25rem,min(8cqw,11cqh),5rem)]',
};

const graphemes = new Intl.Segmenter();

function isGroup(symbol: string): boolean {
  return [...graphemes.segment(symbol)].length > 1;
}

/** Decorative: the item's label is its accessible name, given by the caller. */
export function ItemPicture({ item, assetUrl, size = 'md' }: ItemPictureProps) {
  if (item.image) {
    return (
      <img
        src={assetUrl(item.image)}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`${IMAGE_SIZE[size]} max-w-full object-contain`}
      />
    );
  }
  if (item.symbol && isGroup(item.symbol)) {
    // "🐟 🐟🐟🐟" is one and three: each part keeps its own line, however narrow the tile is.
    const parts = item.symbol.split(' ');
    return (
      <span
        aria-hidden="true"
        className={`${GROUP_SIZE[parts.length > 1 ? 'sm' : size]} flex max-w-full flex-col gap-[0.5em] text-center leading-none wrap-anywhere`}
      >
        {parts.map((part, index) => (
          <span key={index}>{part}</span>
        ))}
      </span>
    );
  }
  if (item.symbol) {
    return (
      <span aria-hidden="true" className={`${SYMBOL_SIZE[size]} leading-none`}>
        {item.symbol}
      </span>
    );
  }
  return null;
}
