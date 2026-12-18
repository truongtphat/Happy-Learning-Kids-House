import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { listMedia, type MediaAsset } from '../../media/media-api';

export interface ImagePathFieldProps {
  label: string;
  value: string | undefined;
  readOnly: boolean;
  onChange: (value: string | undefined) => void;
}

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

  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-base">
        {label}
        <input
          type="text"
          className="rounded-md border border-border p-2 text-base"
          value={value ?? ''}
          disabled={readOnly}
          onChange={(event) => onChange(event.target.value || undefined)}
        />
      </label>
      {images.length > 0 ? (
        <label htmlFor={pickerId} className="flex flex-col gap-1 text-base">
          {t('editor.image.pick')}
          <select
            id={pickerId}
            className="rounded-md border border-border p-2 text-base"
            value={value ?? ''}
            disabled={readOnly}
            onChange={(event) => onChange(event.target.value || undefined)}
          >
            <option value="">{t('editor.image.none')}</option>
            {images.map((asset) => (
              <option key={asset.id} value={asset.r2Key}>
                {asset.r2Key}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}
