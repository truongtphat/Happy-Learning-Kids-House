import type { components } from '@dreamylearn/api-client';
import { useTranslation } from 'react-i18next';

import { Panel } from '../../shared/ui/Panel';
import { MediaPicture } from './MediaPicture';

type ContentPicture = components['schemas']['ContentPicture'];

/** Where uploaded pictures come from, so nobody accepts copied art without having read it. */
export function PictureOrigins({ pictures }: { pictures: readonly ContentPicture[] }) {
  const { t } = useTranslation();
  const uploaded = pictures.filter(({ source }) => source);
  if (uploaded.length === 0) return null;

  return (
    <Panel title={t('media.origins.title')}>
      <p className="mb-3 text-ink-soft">{t('media.origins.check')}</p>
      <ul className="flex flex-col gap-3">
        {uploaded.map(({ mediaId, file, source, drawnWith }) => (
          <li key={mediaId} className="flex items-center gap-3">
            <MediaPicture
              mediaId={mediaId}
              name={file}
              className="size-16 shrink-0 rounded-xl border border-border bg-card"
            />
            <div className="min-w-0 break-words">
              <p>{t('media.origins.source', { source })}</p>
              <p className="text-ink-soft">{t('media.origins.drawnWith', { tool: drawnWith })}</p>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
