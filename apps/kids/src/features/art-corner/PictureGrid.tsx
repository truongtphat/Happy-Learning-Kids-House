import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import type { ColoringPicture } from '@dreamylearn/lesson-schema';
import { useTranslation } from 'react-i18next';

import { artCornerFileUrl } from '../packs';
import { BLANK_PAGE } from './desk/draw-address';
import { SheetButton, SheetGrid } from './Sheet';

type PictureGridProps = {
  pictures: readonly ColoringPicture[];
  onStart: (pictureId: string) => void;
};

export function PictureGrid({ pictures, onStart }: PictureGridProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  return (
    <SheetGrid>
      <li>
        <SheetButton name={t('draw.blank')} onPress={() => onStart(BLANK_PAGE)}>
          <svg viewBox="0 0 200 200" className="size-full text-primary" aria-hidden="true">
            <path
              d="M52 126c18-52 36 34 54-8s22-40 42-12"
              fill="none"
              stroke="currentColor"
              strokeWidth="9"
              strokeLinecap="round"
            />
          </svg>
        </SheetButton>
      </li>
      {pictures.map(({ id, name, image }) => (
        <li key={id}>
          <SheetButton name={localize(name, language)} onPress={() => onStart(id)}>
            <img
              src={artCornerFileUrl(image)}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full"
            />
          </SheetButton>
        </li>
      ))}
    </SheetGrid>
  );
}
