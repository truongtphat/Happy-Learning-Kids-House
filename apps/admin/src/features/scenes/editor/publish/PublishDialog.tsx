import { useLanguage } from '@dreamylearn/language/i18n';
import type { SceneDraft } from '@dreamylearn/lesson-schema';
import { Button, ToolIcon } from '@dreamylearn/ui';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Dialog } from '../../../../shared/ui/Dialog';
import { FilterButtons } from '../../../../shared/ui/FilterButtons';
import { Notice } from '../../../../shared/ui/Notice';
import type { MediaAsset } from '../../../media/media-api';
import { mediaFileName } from '../../../media/media-name';
import { PREVIEW_PATH } from '../../../preview/open-preview';
import type { LoadPictures } from '../../../preview/preview-pictures';
import type { StaffResult } from '../../../session/staff-call';
import { SceneUses } from '../../list/SceneUses';
import type { SceneName, SceneUse } from '../../scenes-api';
import { SCREEN_SIZES, SCREENS } from '../canvas/screen-sizes';
import { useSceneFrame } from '../canvas/use-scene-frame';
import { totalBytes } from '../panels/total-bytes';
import { checkScene, type SceneCheck } from './scene-checks';
import { useMeasuredScreens } from './use-measured-screens';

/** The picture of the screen in this window, in pixels. */
const SHOWN = { width: 430, height: 300 };

type PublishDialogProps = {
  kidsOrigin: string;
  scene: SceneDraft;
  name: SceneName;
  usedBy: readonly SceneUse[];
  pictures: readonly MediaAsset[];
  pictureName: (file: string) => string;
  loadPictures: LoadPictures;
  publish: () => Promise<StaffResult<unknown>>;
  onPublished: () => void;
  /** Goes back to the editor, to the friend and screen the check is about. */
  onShow: (check: SceneCheck) => void;
  onClose: () => void;
};

/** Looks at every screen with the real kids app, says what is wrong, and publishes. */
export function PublishDialog({
  kidsOrigin,
  scene,
  name,
  usedBy,
  pictures,
  pictureName,
  loadPictures,
  publish,
  onPublished,
  onShow,
  onClose,
}: PublishDialogProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const frame = useRef<HTMLIFrameElement>(null);
  const { layout, hasFailed, tryAgain, attempt } = useSceneFrame({
    kidsOrigin,
    frameRef: frame,
    scene,
    language,
    loadPictures,
  });
  const { size, setSize, layouts, isDone } = useMeasuredScreens(layout);
  const [errorKey, setErrorKey] = useState<string>();
  const [busy, setBusy] = useState(false);

  const checks = checkScene({
    scene,
    name,
    knownFiles: new Set(pictures.map(mediaFileName)),
    totalBytes: totalBytes(scene, pictures),
    layouts,
  });
  const hasErrors = checks.some(({ kind }) => kind === 'error');
  const { width, height } = SCREEN_SIZES[size];
  const scale = Math.min(SHOWN.width / width, SHOWN.height / height);

  async function confirm() {
    setBusy(true);
    setErrorKey(undefined);
    const result = await publish();
    setBusy(false);
    if (result.ok) onPublished();
    else setErrorKey(result.errorKey);
  }

  const textOf = (check: SceneCheck) =>
    t(`scenes.checks.${check.text}`, {
      name: check.image && pictureName(check.image),
      screen: check.size && t(`scenes.screens.${check.size}`),
      size: check.kilobytes,
    });

  return (
    <Dialog title={t('scenes.publish')} size="wide" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="grid gap-5 md:grid-cols-[27rem_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-3">
            <FilterButtons
              label={t('scenes.canvas.screen')}
              value={size}
              onChange={(next) => {
                if (isDone) setSize(next);
              }}
              options={SCREENS.map((value) => ({ value, label: t(`scenes.screens.${value}`) }))}
            />
            <div
              className="relative overflow-hidden rounded-xl bg-surface-muted"
              style={{ width: width * scale, height: height * scale }}
            >
              <iframe
                key={attempt}
                ref={frame}
                title={t('editor.preview.title')}
                src={`${kidsOrigin}${PREVIEW_PATH}`}
                sandbox="allow-scripts allow-same-origin"
                referrerPolicy="no-referrer"
                tabIndex={-1}
                className="pointer-events-none absolute top-0 left-0 origin-top-left bg-card"
                style={{ width, height, transform: `scale(${scale})` }}
              />
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            {isDone || hasFailed ? null : <p role="status">{t('scenes.publishing.looking')}</p>}
            {hasFailed ? (
              <Notice tone="error">
                <p>{t('editor.preview.failed')}</p>
                <Button size="compact" variant="secondary" onClick={tryAgain}>
                  {t('scenes.canvas.tryAgain')}
                </Button>
              </Notice>
            ) : null}
            {isDone && checks.length === 0 ? (
              <Notice tone="success">{t('scenes.publishing.allGood')}</Notice>
            ) : null}
            {isDone ? (
              <ul className="flex flex-col gap-2">
                {checks.map((check) => (
                  <li key={`${check.text} ${check.friendId ?? check.image} ${check.size}`}>
                    <button
                      type="button"
                      onClick={() => onShow(check)}
                      className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-4 py-2 text-left focus-visible:outline-3 focus-visible:outline-primary ${check.kind === 'error' ? 'bg-retry-soft' : 'bg-surface-muted'}`}
                    >
                      <ToolIcon name={check.kind === 'error' ? 'close' : 'warn'} />
                      <span>
                        <strong>{t(`scenes.publishing.${check.kind}`)}</strong> {textOf(check)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <SceneUses uses={usedBy} />
            <p className="text-ink-soft">{t('scenes.reachesChildren')}</p>
          </div>
        </div>
        {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button size="compact" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            size="compact"
            disabled={busy || !isDone || hasErrors}
            onClick={() => void confirm()}
          >
            {t('scenes.publishing.publish')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
