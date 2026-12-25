import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import {
  type ArtCorner,
  changePicture,
  type ColoringPicture,
  orderPictures,
  removePicture,
} from './art-corner-api';
import type { SaveChange } from './ArtCornerScreen';
import { PictureRow } from './PictureRow';

type PictureListProps = {
  pictures: ArtCorner['pictures'];
  busy: boolean;
  onSave: SaveChange;
  onTry?: (picture: ColoringPicture) => void;
};

export function PictureList({ pictures, busy, onSave, onTry }: PictureListProps) {
  const { t } = useTranslation();
  const [removing, setRemoving] = useState<ColoringPicture>();

  function move(index: number, step: -1 | 1) {
    const ids = pictures.map(({ id }) => id);
    [ids[index], ids[index + step]] = [ids[index + step]!, ids[index]!];
    void onSave(() => orderPictures(ids));
  }

  if (pictures.length === 0) return <p>{t('artCorner.pictures.empty')}</p>;

  return (
    <>
      <ul className="flex flex-col gap-3">
        {pictures.map((picture, index) => (
          <PictureRow
            key={picture.id}
            picture={picture}
            busy={busy}
            isFirst={index === 0}
            isLast={index === pictures.length - 1}
            onChange={(change) => void onSave(() => changePicture(picture.id, change))}
            onMove={(step) => move(index, step)}
            onRemove={() => setRemoving(picture)}
            onTry={onTry ? () => onTry(picture) : undefined}
          />
        ))}
      </ul>
      {removing ? (
        <ConfirmDialog
          title={t('artCorner.removeQuestion')}
          confirmLabel={t('artCorner.remove')}
          onConfirm={() => {
            void onSave(() => removePicture(removing.id));
            setRemoving(undefined);
          }}
          onCancel={() => setRemoving(undefined)}
        >
          <p>{t('artCorner.pictures.startedStay')}</p>
        </ConfirmDialog>
      ) : null}
    </>
  );
}
