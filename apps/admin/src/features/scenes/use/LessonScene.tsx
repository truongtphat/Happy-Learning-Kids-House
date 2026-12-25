import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { Button } from '@dreamylearn/ui';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoadable } from '../../../shared/api/use-loadable';
import { Notice } from '../../../shared/ui/Notice';
import { ScenePicture } from '../list/ScenePicture';
import { loadScenes } from '../load-scenes';
import { chooseLessonScene } from '../scenes-api';
import { ownScene } from './scene-of-lesson';
import { ScenePicker } from './ScenePicker';

/** On the page of a lesson: its own scene, or the one of its island. */
export function LessonScene({ lessonId }: { lessonId: string }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const headingId = useId();
  const [state, reload] = useLoadable(loadScenes);
  const [isChoosing, setIsChoosing] = useState(false);
  const scene = state.status === 'ready' ? ownScene(state.data.scenes, lessonId) : undefined;

  return (
    <section aria-labelledby={headingId} className="flex flex-col items-start gap-3">
      <h2 id={headingId} className="font-heading text-xl font-semibold">
        {t('scenes.use.lesson')}
      </h2>
      {state.status === 'loading' ? <p role="status">{t('nav.loading')}</p> : null}
      {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
      {state.status === 'ready' ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            {scene ? (
              <ScenePicture
                scene={scene}
                pictureIds={state.data.pictureIds}
                className="w-28 rounded-lg"
              />
            ) : null}
            <p>{scene ? localize(scene.name, language) : t('scenes.use.sameAsIsland')}</p>
            <Button size="compact" variant="secondary" onClick={() => setIsChoosing(true)}>
              {t('scenes.use.choose')}
            </Button>
          </div>
          <p className="text-ink-soft">{t('scenes.reachesChildren')}</p>
          {isChoosing ? (
            <ScenePicker
              title={t('scenes.use.lesson')}
              noneLabel={t('scenes.use.sameAsIsland')}
              scenes={state.data.scenes}
              pictureIds={state.data.pictureIds}
              chosenId={scene?.id ?? null}
              save={(sceneId) => chooseLessonScene(lessonId, sceneId)}
              onSaved={() => {
                setIsChoosing(false);
                reload();
              }}
              onCancel={() => setIsChoosing(false)}
            />
          ) : null}
        </>
      ) : null}
    </section>
  );
}
