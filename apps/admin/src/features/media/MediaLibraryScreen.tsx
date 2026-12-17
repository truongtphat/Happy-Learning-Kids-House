import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useSession } from '../session/session';
import { listMedia, type MediaAsset, type MediaFilters } from './media-api';
import { formatFileSize } from './upload-rules';
import { UploadForm } from './UploadForm';

type Loadable =
  | { status: 'loading' }
  | { status: 'ready'; items: MediaAsset[] }
  | { status: 'failed'; errorKey: string };

const UPLOAD_ROLES = ['admin', 'author'];

export function MediaLibraryScreen() {
  const { t, i18n } = useTranslation();
  const session = useSession();
  const canUpload = session.status === 'signedIn' && UPLOAD_ROLES.includes(session.role);
  const [kindFilter, setKindFilter] = useState('');
  const [localeFilter, setLocaleFilter] = useState('');
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<Loadable>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    const filters: MediaFilters = {
      kind: kindFilter === 'image' || kindFilter === 'audio' ? kindFilter : undefined,
      locale: localeFilter || undefined,
    };
    void listMedia(filters).then((result) => {
      if (!active) return;
      setState(
        result.ok
          ? { status: 'ready', items: result.data }
          : { status: 'failed', errorKey: result.errorKey },
      );
    });
    return () => {
      active = false;
    };
  }, [kindFilter, localeFilter, revision]);

  return (
    <section className="flex flex-col gap-4">
      <h1 className="font-heading text-3xl">{t('media.title')}</h1>
      {canUpload ? <UploadForm onUploaded={() => setRevision((value) => value + 1)} /> : null}

      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col gap-1">
          {t('media.filters.kind')}
          <select
            className="rounded-md border border-border p-2"
            value={kindFilter}
            onChange={(event) => setKindFilter(event.target.value)}
          >
            <option value="">{t('media.filters.all')}</option>
            <option value="image">{t('media.kinds.image')}</option>
            <option value="audio">{t('media.kinds.audio')}</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          {t('media.filters.locale')}
          <select
            className="rounded-md border border-border p-2"
            value={localeFilter}
            onChange={(event) => setLocaleFilter(event.target.value)}
          >
            <option value="">{t('media.filters.all')}</option>
            <option value="en">en</option>
            <option value="vi">vi</option>
          </select>
        </label>
      </div>

      {state.status === 'loading' ? <p role="status">{t('media.loading')}</p> : null}
      {state.status === 'failed' ? (
        <p role="alert" className="text-retry">
          {t(state.errorKey)}
        </p>
      ) : null}
      {state.status === 'ready' && state.items.length === 0 ? (
        <p className="text-ink-soft">{t('media.empty')}</p>
      ) : null}
      {state.status === 'ready' && state.items.length > 0 ? (
        <table className="w-full border-collapse text-left text-base">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="p-2">
                {t('media.columns.kind')}
              </th>
              <th scope="col" className="p-2">
                {t('media.columns.size')}
              </th>
              <th scope="col" className="p-2">
                {t('media.columns.key')}
              </th>
            </tr>
          </thead>
          <tbody>
            {state.items.map((item) => (
              <tr key={item.id} className="border-b border-border">
                <td className="p-2">{t(`media.kinds.${item.kind}`)}</td>
                <td className="p-2">{formatFileSize(Number(item.bytes), i18n.language)}</td>
                <td className="p-2 font-mono text-sm">{item.r2Key}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}
