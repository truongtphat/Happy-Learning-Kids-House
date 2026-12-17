import type { Item } from '@dreamylearn/lesson-schema';

import type { Language } from '../../../shared/i18n/i18n';
import { localize } from '../../../shared/i18n/localize';

export function itemName(item: Item, language: Language): string {
  return localize(item.label, language);
}

export type ItemPictureProps = {
  item: Item;
  assetUrl: (file: string) => string;
  size?: 'md' | 'lg';
};

const IMAGE_SIZE = { md: 'h-16 w-16', lg: 'h-24 w-24 md:h-28 md:w-28' } as const;
const SYMBOL_SIZE = { md: 'text-5xl', lg: 'text-6xl md:text-7xl' } as const;

/** Decorative: the item's label is its accessible name, given by the caller. */
export function ItemPicture({ item, assetUrl, size = 'md' }: ItemPictureProps) {
  if (item.image) {
    return (
      <img
        src={assetUrl(item.image)}
        alt=""
        aria-hidden="true"
        className={`${IMAGE_SIZE[size]} object-contain`}
      />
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
