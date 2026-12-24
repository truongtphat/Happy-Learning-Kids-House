import { DEFAULT_LANGUAGE, LANGUAGES } from '@dreamylearn/language';
import { Button, ToolIcon } from '@dreamylearn/ui';
import { type DragEvent, type FormEvent, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { languageName } from '../../shared/i18n/language-name';
import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { Panel } from '../../shared/ui/Panel';
import { uploadMedia } from './media-api';
import { MAX_MEDIA_NAME_LENGTH, suggestedName } from './media-name';
import {
  checkUploadFile,
  formatFileSize,
  kindOfFile,
  MEDIA_ACCEPT,
  MEDIA_SIZE_LIMIT_BYTES,
  type MediaKind,
} from './upload-rules';

type PendingFile = {
  id: number;
  file: File;
  kind: MediaKind;
  name: string;
  locale: string;
  uploading: boolean;
  errorKey?: string;
  /** Refused before sending, so trying again cannot help. */
  refused: boolean;
};

function toPendingFile(file: File, id: number): PendingFile {
  const kind = kindOfFile(file);
  const problem = kind ? checkUploadFile(file, kind) : 'unsupported_media';
  return {
    id,
    file,
    kind: kind ?? 'image',
    name: suggestedName(file.name),
    locale: DEFAULT_LANGUAGE,
    uploading: false,
    errorKey: problem ? `errors.${problem}` : undefined,
    refused: problem !== undefined,
  };
}

export function UploadForm({ onUploaded }: { onUploaded: () => void }) {
  const { t } = useTranslation();
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [draggedOver, setDraggedOver] = useState(false);
  const nextId = useRef(0);
  const inputId = useId();
  const ready = pending.filter((item) => !item.refused);
  const uploading = pending.some((item) => item.uploading);

  function addFiles(files: Iterable<File>) {
    const added = Array.from(files, (file) => toPendingFile(file, (nextId.current += 1)));
    setPending((current) => [...current, ...added]);
  }

  function change(id: number, patch: Partial<PendingFile>) {
    setPending((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function remove(id: number) {
    setPending((current) => current.filter((item) => item.id !== id));
  }

  async function upload(item: PendingFile): Promise<boolean> {
    change(item.id, { uploading: true, errorKey: undefined });
    const { file, kind, name, locale } = item;
    const result = await uploadMedia({
      file,
      kind,
      name: name.trim(),
      locale: kind === 'audio' ? locale : undefined,
    });
    if (result.ok) remove(item.id);
    else change(item.id, { uploading: false, errorKey: result.errorKey });
    return result.ok;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const results = await Promise.all(ready.map(upload));
    if (results.includes(true)) onUploaded();
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDraggedOver(false);
    addFiles(event.dataTransfer.files);
  }

  return (
    <Panel>
      <form
        aria-label={t('media.upload.title')}
        className="flex flex-col gap-4"
        onSubmit={(event) => void submit(event)}
      >
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDraggedOver(true);
          }}
          onDragLeave={() => setDraggedOver(false)}
          onDrop={drop}
          className={`flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-5 text-center ${draggedOver ? 'border-primary bg-primary-soft' : 'border-ink-soft'}`}
        >
          <ToolIcon name="upload" size={28} />
          <p className="font-bold max-sm:hidden">{t('media.upload.drop')}</p>
          <p className="text-ink-soft">PNG, JPEG, WebP · OGG, MP3, MP4</p>
          <label
            htmlFor={inputId}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-[var(--radius-button)] border-2 border-primary bg-card px-4 font-heading font-semibold text-primary has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
          >
            {t('media.upload.choose')}
            <input
              id={inputId}
              type="file"
              multiple
              accept={MEDIA_ACCEPT}
              className="sr-only"
              onChange={(event) => {
                addFiles(event.target.files ?? []);
                // Lets the same file be chosen again after it was removed.
                event.target.value = '';
              }}
            />
          </label>
        </div>

        {pending.length > 0 ? (
          <>
            <ul className="flex flex-col gap-3">
              {pending.map((item) => (
                <PendingRow
                  key={item.id}
                  item={item}
                  onChange={(patch) => change(item.id, patch)}
                  onRemove={() => remove(item.id)}
                />
              ))}
            </ul>
            <div>
              <Button size="compact" type="submit" disabled={uploading || ready.length === 0}>
                {uploading ? t('media.upload.submitting') : t('media.upload.submit')}
              </Button>
            </div>
          </>
        ) : null}
      </form>
    </Panel>
  );
}

type PendingRowProps = {
  item: PendingFile;
  onChange: (patch: Partial<PendingFile>) => void;
  onRemove: () => void;
};

function PendingRow({ item, onChange, onRemove }: PendingRowProps) {
  const { t, i18n } = useTranslation();
  const limit = formatFileSize(MEDIA_SIZE_LIMIT_BYTES[item.kind], i18n.language);

  return (
    <li className="flex flex-wrap items-end gap-3 border-t border-border pt-3">
      <label className="flex min-w-0 flex-1 basis-60 flex-col gap-1">
        <span className="break-all">
          {item.kind === 'image' ? t('media.upload.name') : t('voices.fields.name')} (
          {item.file.name})
        </span>
        <input
          className={INPUT_CLASSES}
          value={item.name}
          maxLength={MAX_MEDIA_NAME_LENGTH}
          disabled={item.uploading || item.refused}
          onChange={(event) => onChange({ name: event.target.value })}
        />
      </label>
      {item.kind === 'audio' && !item.refused ? (
        <label className="flex flex-col gap-1">
          {t('media.upload.locale')}
          <select
            className={INPUT_CLASSES}
            value={item.locale}
            disabled={item.uploading}
            onChange={(event) => onChange({ locale: event.target.value })}
          >
            {LANGUAGES.map((locale) => (
              <option key={locale} value={locale}>
                {languageName(locale, i18n.language)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {item.uploading ? (
        <p role="status" className="py-2">
          {t('media.upload.submitting')}
        </p>
      ) : (
        <Button
          size="compact"
          variant="ghost"
          aria-label={`${t('editor.activities.remove')}: ${item.file.name}`}
          onClick={onRemove}
        >
          {t('editor.activities.remove')}
        </Button>
      )}
      {item.errorKey ? (
        <p role="alert" className="flex basis-full items-center gap-2">
          <ToolIcon name="warn" size={20} className="text-retry" />
          {t(item.errorKey, { limit })}
        </p>
      ) : null}
    </li>
  );
}
