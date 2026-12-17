import { ScreenFrame } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { LessonRun } from '../lesson-player/LessonRun';
import { usePreviewLesson } from './use-preview-lesson';

// Plays a lesson sent from the admin editor. Progress is never written here.
export function PreviewScreen() {
  const { t } = useTranslation();
  const preview = usePreviewLesson();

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

  const { pack } = preview;
  return (
    <>
      <p role="note" className="bg-surface-muted p-2 text-center text-lg text-ink-soft">
        {t('preview.banner')}
      </p>
      <LessonRun
        key={pack.lessonId}
        lessonRef={{ lessonId: pack.lessonId, version: 1, title: pack.objective }}
        pack={pack}
        onExit={() => window.close()}
        persistProgress={false}
      />
    </>
  );
}
