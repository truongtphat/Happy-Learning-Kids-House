import type { Item } from '@dreamylearn/lesson-schema';

import type { Language } from '../../../shared/i18n/i18n';
import { itemName } from './item-name';
import { ItemPicture, type ItemPictureSize } from './ItemPicture';
import type { LabelSize } from './label-size';

export type ItemFaceProps = {
  item: Item;
  language: Language;
  assetUrl: (file: string) => string;
  size?: ItemPictureSize;
  /** From `labelSize` for the whole set. */
  textSize: LabelSize;
};

const TEXT_SIZES: Record<LabelSize, string> = {
  normal: 'text-[clamp(1.25rem,4cqw,1.875rem)] sideways-phone:text-[1.25rem]',
  medium: 'text-[clamp(1.25rem,min(5.5cqw,10cqh),3rem)]',
  large: 'text-[clamp(2rem,min(8cqw,12cqh),4rem)]',
};

/** An item as shown in matching and ordering: its picture and its name. */
export function ItemFace({ item, language, assetUrl, size = 'md', textSize }: ItemFaceProps) {
  const name = itemName(item, language);
  return (
    <>
      <ItemPicture item={item} assetUrl={assetUrl} size={size} />
      <span
        className={item.hideLabel ? 'sr-only' : `max-w-full break-words ${TEXT_SIZES[textSize]}`}
      >
        {name}
      </span>
    </>
  );
}
