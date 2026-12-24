import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { islandLessons, type LessonRef } from '@dreamylearn/lesson-schema';
import { Button, Icon, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { ISLAND_ART } from '../../shared/ui/art';
import { ArtImage } from '../../shared/ui/ArtImage';
import { useCatalog } from '../packs';
import { DEMO_LESSON_IDS } from './access-state';
import { getAccessState } from './access-store';

/** What a visitor without an account can play. Nothing here is saved. */
export function TryScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const catalog = useCatalog();
  const language = useLanguage();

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
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
        {demoLessons.map(({ island, lesson }) => (
          <li key={lesson.lessonId}>
            <button
              type="button"
              className="flex w-full flex-col overflow-hidden rounded-[32px] border-2 border-border bg-card text-left shadow-soft transition-transform active:scale-[0.98] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:active:scale-100"
              onClick={() => navigate(`/lesson/${lesson.lessonId}`)}
            >
              <ArtImage
                art={ISLAND_ART[island]}
                alt=""
                sizes="(min-width: 640px) 50vw, 100vw"
                priority
                className="h-[clamp(7rem,19dvh,9rem)] w-full object-cover object-[center_62%] sm:h-[clamp(9rem,38dvh,24rem)]"
              />
              <span className="flex w-full items-center gap-4 px-5 py-3 sm:py-4">
                <span className="flex-1">
                  <span className="block text-xl leading-snug text-ink-soft">
                    {t(`islands.${island}`)}
                  </span>{' '}
                  <span className="block font-heading text-2xl font-semibold leading-tight">
                    {localize(lesson.title, language)}
                  </span>
                </span>
                <Icon name="play" size={36} className="text-primary" />
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-col items-center gap-3 text-center">
        <p className="text-xl">{t('try.more')}</p>
        <Button
          variant="secondary"
          icon={<Icon name="adult" />}
          onClick={() => navigate('/parent')}
        >
          {t('welcome.parentArea')}
        </Button>
      </div>
    </ScreenFrame>
  );
}
