import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useLoadable } from '../../../shared/api/use-loadable';
import { Notice } from '../../../shared/ui/Notice';
import { SceneStateBadge } from '../list/SceneStateBadge';
import { getScene } from '../scenes-api';

/** Name and state only; the canvas comes with M15-08. */
export function SceneEditorScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { sceneId = '' } = useParams();
  const [scene] = useLoadable(useCallback(() => getScene(sceneId), [sceneId]));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <Link to="/scenes" className="inline-flex min-h-11 items-center self-start underline">
        {t('scenes.title')}
      </Link>
      {scene.status === 'loading' ? <p role="status">{t('nav.loading')}</p> : null}
      {scene.status === 'failed' ? <Notice tone="error">{t(scene.errorKey)}</Notice> : null}
      {scene.status === 'ready' ? (
        <>
          <h1 className="font-heading text-2xl font-semibold">
            {localize(scene.data.name, language)}
          </h1>
          <SceneStateBadge state={scene.data.state} />
        </>
      ) : null}
    </div>
  );
}
