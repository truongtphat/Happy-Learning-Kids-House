import type { Item } from '@dreamylearn/lesson-schema';

import type { Language } from '../../../shared/i18n/i18n';
import { itemName } from './item-name';
import { ItemPicture, type ItemPictureSize } from './ItemPicture';

export type ItemFaceProps = {
  item: Item;
  language: Language;
  assetUrl: (file: string) => string;
  size?: ItemPictureSize;
  /** From `hasLargeLabels` for the whole set. */
  large: boolean;
};

/** An item as shown in matching and ordering: its picture and its name. */
export function ItemFace({ item, language, assetUrl, size = 'md', large }: ItemFaceProps) {
  const name = itemName(item, language);
  return (
    <>
      <ItemPicture item={item} assetUrl={assetUrl} size={size} />
      <span
        className={
          item.hideLabel
            ? 'sr-only'
            : `max-w-full break-words ${
                large
                  ? 'text-[clamp(2rem,min(8cqw,12cqh),4rem)]'
                  : 'text-[clamp(1.25rem,4cqw,1.875rem)]'
              }`
        }
      >
        {name}
      </span>
    </>
  );
}
