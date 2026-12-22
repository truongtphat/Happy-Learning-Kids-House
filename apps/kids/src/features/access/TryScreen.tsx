import { islandLessons, type LessonRef } from '@dreamylearn/lesson-schema';
import { Button, Icon, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { localize } from '../../shared/i18n/localize';
import { ISLAND_ART } from '../../shared/ui/art';
import { ArtImage } from '../../shared/ui/ArtImage';
import { useCatalog } from '../packs';
import { DEMO_LESSON_IDS } from './access-state';
import { getAccessState } from './access-store';

/** What a visitor without an account can play. Nothing here is saved. */
export function TryScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const catalog = useCatalog();
  const language = i18n.language === 'vi' ? 'vi' : 'en';

  // The demo must not be a way around a pass that has ended.
  useEffect(() => {
    void getAccessState().then((state) => {
      if (state !== 'demo') navigate('/map', { replace: true });
    });
  }, [navigate]);

  const islands = catalog.status === 'ready' ? catalog.value.islands : [];
  const demoLessons = islands.flatMap((island) =>
    islandLessons(island)
      .filter((lesson: LessonRef) => DEMO_LESSON_IDS.includes(lesson.lessonId))
      .map((lesson) => ({ island: island.id, lesson })),
  );

  return (
    <ScreenFrame
      topBar={
        <TopBar title={t('try.title')} backLabel={t('nav.back')} onBack={() => navigate('/')} />
      }
    >
      {catalog.status === 'error' ? (
        <div className="flex flex-col items-center gap-4">
          <p className="text-center text-xl">{t('map.loadError')}</p>
          <Button variant="secondary" icon={<Icon name="again" />} onClick={catalog.reload}>
            {t('common.retry')}
          </Button>
        </div>
      ) : null}
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {demoLessons.map(({ island, lesson }) => (
          <li key={lesson.lessonId}>
            <button
              type="button"
              className="flex min-h-24 w-full items-center gap-4 rounded-[var(--radius-card)] border-2 border-border bg-card p-4 text-left focus-visible:outline-4 focus-visible:outline-primary"
              onClick={() => navigate(`/lesson/${lesson.lessonId}`)}
            >
              <ArtImage
                art={ISLAND_ART[island]}
                alt=""
                sizes="64px"
                className="h-16 w-12 rounded object-cover"
              />
              <span className="font-heading text-2xl">{localize(lesson.title, language)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="text-xl">{t('try.more')}</p>
        <Button variant="secondary" onClick={() => navigate('/parent')}>
          {t('welcome.parentArea')}
        </Button>
      </div>
    </ScreenFrame>
  );
}
