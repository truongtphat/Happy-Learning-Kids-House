import type { LessonRef, Level } from '@dreamylearn/lesson-schema';
import { Button, Icon } from '@dreamylearn/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import type { Language } from '../../shared/i18n/i18n';
import { localize } from '../../shared/i18n/localize';
import type { ArtAsset } from '../../shared/ui/art';
import { ArtImage } from '../../shared/ui/ArtImage';
import { NextLessonBar } from '../next-lesson';
import type { LessonProgress } from '../progress';
import { LessonPath } from './LessonPath';

export type PathScreenProps = {
  art: ArtAsset;
  title: string;
  stars: number;
  /** Left out until it is known which lessons to show. */
  levels: Level[] | undefined;
  progress: Record<string, LessonProgress>;
  next: LessonRef | undefined;
  /** Takes the place of the next lesson when there is nothing left to play. */
  finishedMessage?: string;
  language: Language;
  pathSwitch?: ReactNode;
  onBack: () => void;
  onOpen: (lessonId: string) => void;
};

export function PathScreen({
  art,
  title,
  stars,
  levels,
  progress,
  next,
  finishedMessage,
  language,
  pathSwitch,
  onBack,
  onOpen,
}: PathScreenProps) {
  const { t } = useTranslation();
  return (
    <div className="grid h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] grid-rows-[clamp(9.5rem,27dvh,21rem)_minmax(0,1fr)] bg-paper beside:grid-cols-[38%_minmax(0,1fr)] beside:grid-rows-1">
      <div className="relative min-h-0">
        <ArtImage
          art={art}
          alt=""
          sizes="(min-width: 900px) 60vw, 100vw"
          priority
          className="absolute inset-0 h-full w-full object-cover object-[center_62%]"
        />
        <Button
          variant="secondary"
          icon={<Icon name="map" />}
          className="absolute left-4 top-4"
          onClick={onBack}
        >
          {t('nav.map')}
        </Button>
      </div>
      <div className="relative -mt-6 flex min-h-0 flex-col rounded-t-[24px] bg-paper beside:mt-0 beside:rounded-none">
        <main className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 sm:px-7">
          <header className="flex items-center justify-between gap-4 px-2 pb-2 pt-4 md:pt-6">
            <h1 className="font-heading text-3xl font-semibold leading-tight md:text-4xl">
              {title}
            </h1>
            <p className="flex items-center gap-1.5 font-heading text-2xl font-semibold">
              <Icon name="star" size={30} className="text-reward" />
              <span aria-hidden="true">{stars}</span>
              <span className="sr-only">{t('map.stars', { count: stars })}</span>
            </p>
          </header>
          {pathSwitch}
          {levels ? (
            <LessonPath
              levels={levels}
              progress={progress}
              nextLessonId={next?.lessonId}
              language={language}
              onOpen={onOpen}
            />
          ) : null}
        </main>
        {/* The height is kept free from the start, so the path does not move when the bar arrives. */}
        <div className="relative min-h-27 short:min-h-22">
          {next ? (
            <NextLessonBar
              lessonTitle={localize(next.title, language)}
              onPlay={() => onOpen(next.lessonId)}
            />
          ) : null}
          {!next && finishedMessage ? (
            <footer className="flex min-h-27 items-center justify-center gap-4 rounded-t-[24px] bg-card px-5 py-3 shadow-soft short:min-h-22 short:py-2">
              <Icon name="star" size={36} className="shrink-0 text-reward" />
              <p className="text-balance font-heading text-2xl font-semibold leading-tight">
                {finishedMessage}
              </p>
            </footer>
          ) : null}
        </div>
      </div>
    </div>
  );
}
