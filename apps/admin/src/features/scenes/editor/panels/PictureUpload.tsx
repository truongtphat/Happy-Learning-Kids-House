import { Button } from '@dreamylearn/ui';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FileDrop } from '../../../../shared/ui/FileDrop';
import { INPUT_CLASSES } from '../../../../shared/ui/input-classes';
import { Notice } from '../../../../shared/ui/Notice';
import { type MediaAsset, uploadMedia } from '../../../media/media-api';
import { MAX_MEDIA_NAME_LENGTH, suggestedName } from '../../../media/media-name';
import { PICTURE_TYPES, type PictureUse, preparePicture, readPicture } from './prepare-picture';

type PictureUploadProps = { use: PictureUse; onUploaded: (picture: MediaAsset) => void };
type Ready = { file: Blob; url: string };

/** Shrinks a picture, shows it before and after, and adds it to the media library. */
export function PictureUpload({ use, onUploaded }: PictureUploadProps) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<ImageData>();
  const [name, setName] = useState('');
  const [withoutWhite, setWithoutWhite] = useState(use === 'friend');
  const [ready, setReady] = useState<Ready>();
  const [errorKey, setErrorKey] = useState<string>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!chosen) return;
    let active = true;
    let url: string | undefined;
    void preparePicture(chosen, use, withoutWhite).then((result) => {
      if (!active) return;
      setErrorKey(result.ok ? undefined : result.errorKey);
      if (!result.ok) return;
      url = URL.createObjectURL(result.file);
      setReady({ file: result.file, url });
    });
    return () => {
      active = false;
      setReady(undefined);
      if (url) URL.revokeObjectURL(url);
    };
  }, [chosen, use, withoutWhite]);

  async function choose(file: File | undefined) {
    if (!file) return;
    setErrorKey(undefined);
    const pixels = await readPicture(file, use);
    if (!pixels) {
      setErrorKey('scenes.errors.wrongFile');
      return;
    }
    setName(suggestedName(file.name));
    setChosen(pixels);
  }

  async function upload() {
    if (!ready) return;
    setBusy(true);
    setErrorKey(undefined);
    const file = new File([ready.file], 'picture.webp', { type: ready.file.type });
    const result = await uploadMedia({ file, kind: 'image', name: name.trim() });
    setBusy(false);
    if (result.ok) onUploaded(result.data);
    else setErrorKey(result.errorKey);
  }

  return (
    <section aria-label={t('scenes.pictures.upload')} className="flex flex-col gap-3">
      {chosen ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Sample label={t('scenes.panel.before')}>
              <Pixels picture={chosen} />
            </Sample>
            <Sample label={t('scenes.panel.after')}>
              {ready ? <img src={ready.url} alt="" className={SAMPLE_CLASSES} /> : null}
            </Sample>
          </div>
          {ready || errorKey ? null : <p role="status">{t('scenes.panel.preparing')}</p>}
          {use === 'friend' ? (
            <label className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                className="size-5 accent-primary"
                checked={withoutWhite}
                onChange={(event) => setWithoutWhite(event.target.checked)}
              />
              {t('scenes.pictures.removeWhite')}
            </label>
          ) : null}
          <label className="flex flex-col gap-1">
            {t('scenes.panel.pictureName')}
            <input
              type="text"
              className={INPUT_CLASSES}
              maxLength={MAX_MEDIA_NAME_LENGTH}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <Button
              size="compact"
              disabled={busy || !ready || name.trim() === ''}
              onClick={() => void upload()}
            >
              {t('scenes.pictures.upload')}
            </Button>
            <Button
              size="compact"
              variant="secondary"
              disabled={busy}
              onClick={() => {
                setChosen(undefined);
                setErrorKey(undefined);
              }}
            >
              {t('scenes.panel.choosePicture')}
            </Button>
          </div>
        </>
      ) : (
        <FileDrop
          title={t('scenes.pictures.upload')}
          hint={t('scenes.panel.uploadHelp')}
          chooseLabel={t('scenes.panel.choosePicture')}
          accept={PICTURE_TYPES.join(',')}
          onFiles={([file]) => void choose(file)}
        />
      )}
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
    </section>
  );
}

const SAMPLE_CLASSES = 'size-full object-contain';

/** On a colored ground, so that see-through parts are visible. */
function Sample({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col gap-1">
      <figcaption>{label}</figcaption>
      <div className="h-36 rounded-lg bg-primary-soft p-2">{children}</div>
    </figure>
  );
}

/** Draws the decoded picture, so the chosen file itself is never shown. */
function Pixels({ picture }: { picture: ImageData }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    canvas.current?.getContext('2d')?.putImageData(picture, 0, 0);
  }, [picture]);
  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      width={picture.width}
      height={picture.height}
      className={SAMPLE_CLASSES}
    />
  );
}
