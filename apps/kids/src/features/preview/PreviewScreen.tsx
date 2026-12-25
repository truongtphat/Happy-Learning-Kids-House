import type { Language } from '@dreamylearn/language';
import { ScreenFrame } from '@dreamylearn/ui';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Desk } from '../art-corner/desk/DrawingScreen';
import { LessonRun } from '../lesson-player/LessonRun';
import { ScenePreview } from './ScenePreview';
import { isEmbedded } from './studio-window';
import { usePictureUrls } from './use-picture-urls';
import { type PreviewState, usePreviewLesson } from './use-preview-lesson';

// Shows what the Studio sends: a lesson, a coloring picture or a scene. Progress is never written here.
export function PreviewScreen() {
  const { t } = useTranslation();
  const preview = usePreviewLesson();
  usePreviewLanguage('language' in preview ? preview.language : undefined);

  if (preview.status === 'waiting') {
    return (
      <ScreenFrame>
        <p role="status" className="text-center text-xl text-ink-soft">
          {t('preview.waiting')}
        </p>
      </ScreenFrame>
    );
  }

  if (preview.status === 'invalid') {
    return (
      <ScreenFrame>
        <section role="alert" className="flex flex-col gap-3 text-lg">
          <h1 className="text-center font-heading text-2xl">{t('preview.invalidTitle')}</h1>
          <ul className="list-disc pl-6">
            {preview.errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </section>
      </ScreenFrame>
    );
  }

  if (preview.status === 'coloring') {
    return <ColoringPreview key={preview.receivedAt} preview={preview} />;
  }

  // Without a key: a changed scene must not start the page again.
  if (preview.status === 'scene') return <ScenePreview preview={preview} />;

  return <PreviewRun key={preview.receivedAt} preview={preview} />;
}

function usePreviewLanguage(language: Language | undefined): void {
  const { i18n } = useTranslation();
  // Not `changeLanguage` from shared/i18n: that would save the choice on this device.
  useEffect(() => {
    if (language) void i18n.changeLanguage(language);
  }, [i18n, language]);
}

type ColoringPreviewProps = { preview: Extract<PreviewState, { status: 'coloring' }> };

function ColoringPreview({ preview }: ColoringPreviewProps) {
  return <Desk {...preview.desk} isPreview onBack={() => window.close()} />;
}

type PreviewRunProps = { preview: Extract<PreviewState, { status: 'ready' }> };

function PreviewRun({ preview }: PreviewRunProps) {
  const { t } = useTranslation();
  const { pack, startAt, pictures, scene } = preview;
  const fileUrls = usePictureUrls(pictures);
  const [round, setRound] = useState(0);

  const previewScene = useMemo(
    () => scene && { scene, pictureUrl: (file: string) => fileUrls?.[file] },
    [scene, fileUrls],
  );
  const lessonRef = useMemo(
    () => ({ lessonId: pack.lessonId, version: 1, title: pack.objective }),
    [pack],
  );

  if (!fileUrls) return null;
  return (
    <LessonRun
      key={`${pack.lessonId}-${round}`}
      lessonRef={lessonRef}
      pack={pack}
      startAt={startAt}
      fileUrls={fileUrls}
      previewScene={previewScene}
      onExit={() => (isEmbedded() ? setRound((current) => current + 1) : window.close())}
      persistProgress={false}
      banner={
        <p role="note" className="bg-surface-muted p-2 text-center text-lg text-ink-soft">
          {t('preview.banner')}
        </p>
      }
    />
  );
}
