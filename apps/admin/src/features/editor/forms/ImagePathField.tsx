import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../../shared/ui/input-classes';
import { listMedia, type MediaAsset } from '../../media/media-api';
import { mediaFileName, mediaName } from '../../media/media-name';
import { MediaPicture } from '../../media/MediaPicture';

export interface ImagePathFieldProps {
  label: string;
  value: string | undefined;
  readOnly: boolean;
  onChange: (value: string | undefined) => void;
}

// Lessons refer to a picture by its file name: publishing refuses a longer path.
// The typed path stays as a fallback so a file name from a seed pack still works.
export function ImagePathField({ label, value, readOnly, onChange }: ImagePathFieldProps) {
  const { t } = useTranslation();
  const pickerId = useId();
  const [images, setImages] = useState<MediaAsset[]>([]);

  useEffect(() => {
    let cancelled = false;
    listMedia({ kind: 'image' })
      .then((result) => {
        if (!cancelled && result.ok) setImages(result.data);
      })
      .catch(() => {
        // The picker is optional: without the list the typed path still works.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const fileName = value?.slice(value.lastIndexOf('/') + 1);
  const chosen = images.find((asset) => mediaFileName(asset) === fileName);

  return (
    <div className="flex items-end gap-3">
      {chosen ? (
        <MediaPicture
          key={chosen.id}
          mediaId={chosen.id}
          name={mediaName(chosen)}
          className="size-20 rounded-xl border border-border bg-card"
        />
      ) : null}
      <div className="grid min-w-0 flex-1 grid-cols-[repeat(auto-fit,minmax(min(11rem,100%),1fr))] gap-3">
        {images.length > 0 ? (
          <label htmlFor={pickerId} className="flex flex-col justify-end gap-1">
            {t('editor.image.pick')}
            <select
              id={pickerId}
              className={INPUT_CLASSES}
              value={fileName ?? ''}
              disabled={readOnly}
              onChange={(event) => onChange(event.target.value || undefined)}
            >
              <option value="">{t('editor.image.none')}</option>
              {fileName && !chosen ? <option value={fileName}>{fileName}</option> : null}
              {images.map((asset) => (
                <option key={asset.id} value={mediaFileName(asset)}>
                  {mediaName(asset)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="flex flex-col justify-end gap-1">
          {label}
          <input
            type="text"
            className={INPUT_CLASSES}
            value={value ?? ''}
            disabled={readOnly}
            onChange={(event) => onChange(event.target.value || undefined)}
          />
        </label>
      </div>
    </div>
  );
}
