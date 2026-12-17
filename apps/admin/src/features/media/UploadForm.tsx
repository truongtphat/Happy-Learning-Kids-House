import { Button } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { uploadMedia } from './media-api';
import {
  checkUploadFile,
  formatFileSize,
  MEDIA_ACCEPT,
  MEDIA_SIZE_LIMIT_BYTES,
  type MediaKind,
} from './upload-rules';

interface UploadFormProps {
  onUploaded: () => void;
}

export function UploadForm({ onUploaded }: UploadFormProps) {
  const { t, i18n } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<MediaKind>('image');
  const [locale, setLocale] = useState('en');
  const [errorKey, setErrorKey] = useState<string>();
  const [uploading, setUploading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorKey(undefined);
    if (!file) {
      setErrorKey('errors.missing_file');
      return;
    }
    const problem = checkUploadFile(file, kind);
    if (problem) {
      setErrorKey(`errors.${problem}`);
      return;
    }

    setUploading(true);
    const result = await uploadMedia({ file, kind, locale });
    setUploading(false);
    if (result.ok) {
      setFile(null);
      onUploaded();
    } else {
      setErrorKey(result.errorKey);
    }
  }

  return (
    <form
      aria-label={t('media.upload.title')}
      className="flex flex-col gap-4 rounded-md border border-border p-4"
      onSubmit={(event) => void submit(event)}
    >
      <h2 className="font-heading text-2xl">{t('media.upload.title')}</h2>
      <label className="flex flex-col gap-1">
        {t('media.upload.kind')}
        <select
          className="rounded-md border border-border p-2"
          value={kind}
          onChange={(event) => setKind(event.target.value === 'audio' ? 'audio' : 'image')}
        >
          <option value="image">{t('media.kinds.image')}</option>
          <option value="audio">{t('media.kinds.audio')}</option>
        </select>
      </label>
      <label className="flex flex-col gap-1">
        {t('media.upload.locale')}
        <select
          className="rounded-md border border-border p-2"
          value={locale}
          onChange={(event) => setLocale(event.target.value)}
        >
          <option value="en">en</option>
          <option value="vi">vi</option>
        </select>
      </label>
      <div className="flex flex-col gap-1">
        <label htmlFor="media-upload-file">{t('media.upload.file')}</label>
        <input
          id="media-upload-file"
          type="file"
          accept={MEDIA_ACCEPT}
          aria-describedby="media-upload-limit"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <span id="media-upload-limit" className="text-ink-soft">
          {t('media.upload.limit', {
            limit: formatFileSize(MEDIA_SIZE_LIMIT_BYTES[kind], i18n.language),
          })}
        </span>
      </div>

      {errorKey ? (
        <p role="alert" className="text-retry">
          {t(errorKey, { limit: formatFileSize(MEDIA_SIZE_LIMIT_BYTES[kind], i18n.language) })}
        </p>
      ) : null}

      <Button type="submit" disabled={uploading}>
        {uploading ? t('media.upload.submitting') : t('media.upload.submit')}
      </Button>
    </form>
  );
}
