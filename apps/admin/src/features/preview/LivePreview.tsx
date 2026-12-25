import { type Language, LANGUAGES } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { type SceneDraft, validateLessonPack } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FilterButtons } from '../../shared/ui/FilterButtons';
import { PREVIEW_LESSON_MESSAGE, PREVIEW_PATH, PREVIEW_READY_MESSAGE } from './open-preview';
import type { LoadPictures } from './preview-pictures';

export const PREVIEW_DELAY_MS = 600;
const OPEN_LIMIT_MS = 15_000;

type LivePreviewProps = {
  kidsOrigin: string;
  content: unknown;
  /** Where the preview starts; the first activity when left out. */
  activityId?: string;
  /** Shown behind the lesson, as children see it. */
  scene?: SceneDraft;
  loadPictures: LoadPictures;
};

/** The kids app inside the editor: it plays the lesson and saves nothing. */
export function LivePreview({
  kidsOrigin,
  content,
  activityId,
  scene,
  loadPictures,
}: LivePreviewProps) {
  const { t } = useTranslation();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const lastGoodContent = useRef<string>(undefined);
  const [language, setLanguage] = useState<Language>(useLanguage());
  const [readyCount, setReadyCount] = useState(0);
  const [round, setRound] = useState(0);
  const [tookTooLong, setTookTooLong] = useState(false);
  const isReady = readyCount > 0;
  const contentJson = JSON.stringify(content);

  // The frame reports again whenever it reloads, and then needs the lesson again.
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== kidsOrigin || event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type === PREVIEW_READY_MESSAGE) setReadyCount((count) => count + 1);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [kidsOrigin]);

  useEffect(() => {
    if (isReady) return;
    const timer = setTimeout(() => setTookTooLong(true), OPEN_LIMIT_MS);
    return () => clearTimeout(timer);
  }, [isReady]);

  useEffect(() => {
    if (readyCount === 0) return;
    let active = true;
    const timer = setTimeout(async () => {
      if (validateLessonPack(JSON.parse(contentJson)).ok) lastGoodContent.current = contentJson;
      if (lastGoodContent.current === undefined) return;
      const lesson: unknown = JSON.parse(lastGoodContent.current);
      const pictures = await loadPictures([lesson, scene]);
      if (!active) return;
      frameRef.current?.contentWindow?.postMessage(
        { type: PREVIEW_LESSON_MESSAGE, content: lesson, scene, language, activityId, pictures },
        kidsOrigin,
      );
    }, PREVIEW_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [readyCount, contentJson, scene, language, activityId, round, kidsOrigin, loadPictures]);

  return (
    <section aria-labelledby="live-preview-heading" className="flex flex-col gap-3">
      <h2 id="live-preview-heading" className="font-heading text-lg font-semibold">
        {t('editor.preview.title')}
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FilterButtons
          label={t('editor.preview.childLanguage')}
          options={LANGUAGES.map((value) => ({ value, label: value.toUpperCase() }))}
          value={language}
          onChange={setLanguage}
        />
        <Button
          size="compact"
          variant="ghost"
          disabled={!isReady}
          onClick={() => setRound((current) => current + 1)}
        >
          {t('editor.preview.again')}
        </Button>
      </div>
      {tookTooLong && !isReady ? <p role="alert">{t('editor.preview.failed')}</p> : null}
      <iframe
        ref={frameRef}
        title={t('editor.preview.title')}
        src={`${kidsOrigin}${PREVIEW_PATH}`}
        sandbox="allow-scripts allow-same-origin"
        referrerPolicy="no-referrer"
        className="h-[min(42rem,calc(100dvh-15.5rem))] w-full rounded-[var(--radius-card)] border-4 border-surface-muted bg-card"
      />
    </section>
  );
}
