import { LANGUAGES } from '@dreamylearn/language';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { languageName } from '../../shared/i18n/language-name';
import { toSearchText } from '../../shared/search-text';
import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { ListenButton, type SoundSource } from '../../shared/ui/ListenButton';
import { Notice } from '../../shared/ui/Notice';
import { Panel } from '../../shared/ui/Panel';
import { SearchField } from '../../shared/ui/SearchField';
import { useSession } from '../session/session';
import { getMediaFile, listMedia, type MediaAsset, type MediaFilters } from './media-api';
import { mediaName } from './media-name';
import { MediaPicture } from './MediaPicture';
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
  const [query, setQuery] = useState('');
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
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <h1 className="font-heading text-2xl font-semibold">{t('media.title')}</h1>
      {canUpload ? <UploadForm onUploaded={() => setRevision((value) => value + 1)} /> : null}

      <div className="flex flex-wrap items-end gap-3">
        <SearchField label={t('media.search')} value={query} onChange={setQuery} />
        <label className="flex flex-col gap-1">
          {t('media.filters.kind')}
          <select
            className={INPUT_CLASSES}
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
            className={INPUT_CLASSES}
            value={localeFilter}
            onChange={(event) => setLocaleFilter(event.target.value)}
          >
            <option value="">{t('media.filters.all')}</option>
            {LANGUAGES.map((locale) => (
              <option key={locale} value={locale}>
                {languageName(locale, i18n.language)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {state.status === 'loading' ? <p role="status">{t('media.loading')}</p> : null}
      {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
      {state.status === 'ready' ? <MediaResults items={searchMedia(state.items, query)} /> : null}
    </div>
  );
}

function MediaResults({ items }: { items: MediaAsset[] }) {
  const { t, i18n } = useTranslation();
  if (items.length === 0) return <p className="text-ink-soft">{t('media.empty')}</p>;
  const pictures = items.filter((item) => item.kind === 'image');
  const sounds = items.filter((item) => item.kind === 'audio');

  return (
    <>
      {pictures.length > 0 ? (
        <ul
          aria-label={t('media.kinds.image')}
          className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3"
        >
          {pictures.map((picture) => (
            <li
              key={picture.id}
              className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-3 text-center"
            >
              <MediaPicture
                mediaId={picture.id}
                name={mediaName(picture)}
                className="aspect-square w-full"
              />
              <span className="break-words">{mediaName(picture)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {sounds.length > 0 ? (
        <Panel title={t('media.kinds.audio')}>
          <ul>
            {sounds.map((sound) => (
              <li
                key={sound.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border py-2"
              >
                <span className="min-w-0 flex-1 basis-48 font-bold break-words">
                  {mediaName(sound)}
                </span>
                {sound.locale ? <span>{languageName(sound.locale, i18n.language)}</span> : null}
                <span className="text-ink-soft">
                  {formatFileSize(Number(sound.bytes), i18n.language)}
                </span>
                <ListenButton name={mediaName(sound)} openSource={() => openSound(sound.id)} />
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </>
  );
}

function searchMedia(items: MediaAsset[], query: string): MediaAsset[] {
  const text = toSearchText(query.trim());
  return items.filter((item) => toSearchText(mediaName(item)).includes(text));
}

async function openSound(mediaId: string): Promise<SoundSource | undefined> {
  const result = await getMediaFile(mediaId);
  if (!result.ok) return undefined;
  const url = URL.createObjectURL(result.data);
  return { url, release: () => URL.revokeObjectURL(url) };
}
