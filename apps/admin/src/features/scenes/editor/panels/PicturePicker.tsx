import { Button } from '@dreamylearn/ui';
import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Dialog } from '../../../../shared/ui/Dialog';
import { SearchField } from '../../../../shared/ui/SearchField';
import type { MediaAsset } from '../../../media/media-api';
import { mediaFileName, mediaName } from '../../../media/media-name';
import { MediaPicture } from '../../../media/MediaPicture';
import { PictureUpload } from './PictureUpload';
import type { PictureUse } from './prepare-picture';

/** Enough to look through; the search finds the rest. */
const MAX_SHOWN = 60;

type PicturePickerProps = {
  title: string;
  use: PictureUse;
  pictures: readonly MediaAsset[];
  onUploaded: (picture: MediaAsset) => void;
  onChoose: (file: string) => void;
  onClose: () => void;
};

/** A picture from the media library, or a new one. */
export function PicturePicker({
  title,
  use,
  pictures,
  onUploaded,
  onChoose,
  onClose,
}: PicturePickerProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const wanted = useDeferredValue(search).trim().toLocaleLowerCase();
  const found = pictures.filter(
    (picture) =>
      // The only kind of file a scene accepts.
      mediaFileName(picture).endsWith('.webp') &&
      mediaName(picture).toLocaleLowerCase().includes(wanted),
  );

  return (
    <Dialog title={title} size="wide" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <PictureUpload
          use={use}
          onUploaded={(picture) => {
            onUploaded(picture);
            onChoose(mediaFileName(picture));
          }}
        />
        <div className="flex">
          <SearchField label={t('scenes.panel.search')} value={search} onChange={setSearch} />
        </div>
        {found.length === 0 ? <p>{t('scenes.panel.noPictures')}</p> : null}
        <ul className="grid max-h-[45vh] grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3 overflow-y-auto p-1">
          {found.slice(0, MAX_SHOWN).map((picture) => (
            <li key={picture.id}>
              <button
                type="button"
                onClick={() => onChoose(mediaFileName(picture))}
                className="flex h-full w-full flex-col gap-2 rounded-xl border border-border p-2 text-left hover:bg-surface-muted focus-visible:outline-3 focus-visible:outline-primary"
              >
                <MediaPicture
                  mediaId={picture.id}
                  name={mediaFileName(picture)}
                  className="h-24 w-full"
                />
                <span className="break-words">{mediaName(picture)}</span>
              </button>
            </li>
          ))}
        </ul>
        <Button size="compact" variant="secondary" className="self-end" onClick={onClose}>
          {t('common.cancel')}
        </Button>
      </div>
    </Dialog>
  );
}
