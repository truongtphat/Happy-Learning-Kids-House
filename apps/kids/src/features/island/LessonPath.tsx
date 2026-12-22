import { type CatalogIsland, islandLessons } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import type { Language } from '../../shared/i18n/i18n';
import { localize } from '../../shared/i18n/localize';
import { NunuPicture } from '../../shared/ui/NunuPicture';
import { StarRow } from '../lesson-player/completion/StarRow';
import type { LessonProgress } from '../progress';

export type LessonPathProps = {
  island: CatalogIsland;
  progress: Record<string, LessonProgress>;
  nextLessonId: string | undefined;
  language: Language;
  onOpen: (lessonId: string) => void;
};

const MAX_STARS = 3;

export function LessonPath({ island, progress, nextLessonId, language, onOpen }: LessonPathProps) {
  const { t } = useTranslation();
  const numbers = new Map(
    islandLessons(island).map((lesson, index) => [lesson.lessonId, index + 1]),
  );

  return (
    <div className="flex flex-col gap-6">
      {island.levels.map((level) => (
        <section key={level.id} className="flex flex-col gap-3">
          <h2 className="font-heading text-2xl">{localize(level.title, language)}</h2>
          <ol className="flex flex-col gap-3">
            {level.lessons.map((lesson) => {
              const isNext = lesson.lessonId === nextLessonId;
              const title = localize(lesson.title, language);
              const stars = progress[lesson.lessonId]?.bestStars ?? 0;
              return (
                <li key={lesson.lessonId}>
                  {isNext ? (
                    <p className="flex items-center gap-2 text-lg text-primary">
                      <NunuPicture
                        pose="point"
                        label={t('lesson.nunuLabel')}
                        className="h-14 w-auto"
                      />
                      {t('island.youAreHere')}
                    </p>
                  ) : null}
                  <Button
                    variant="secondary"
                    className={`w-full justify-start ${isNext ? 'bg-primary-soft text-ink!' : ''}`}
                    aria-label={`${numbers.get(lesson.lessonId)}. ${t('island.lessonLabel', { title, count: stars })}`}
                    onClick={() => onOpen(lesson.lessonId)}
                  >
                    <span>{numbers.get(lesson.lessonId)}.</span>
                    <span className="flex-1 text-left">{title}</span>
                    <span className="[&_span]:text-2xl">
                      <StarRow stars={stars} max={MAX_STARS} label="" />
                    </span>
                  </Button>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
