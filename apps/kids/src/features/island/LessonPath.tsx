import { type CatalogIsland, islandLessons } from '@dreamylearn/lesson-schema';
import { useLayoutEffect, useRef } from 'react';

import type { Language } from '../../shared/i18n/i18n';
import { localize } from '../../shared/i18n/localize';
import type { LessonProgress } from '../progress';
import { LessonStone } from './LessonStone';
import { COLUMN_WIDTH, pathLine, pathRows, pathSpot, ROW_HEIGHT, stoneDrop } from './path-line';
import { usePathColumns } from './use-path-columns';

export type LessonPathProps = {
  island: CatalogIsland;
  progress: Record<string, LessonProgress>;
  nextLessonId: string | undefined;
  language: Language;
  onOpen: (lessonId: string) => void;
};

export function LessonPath({ island, progress, nextLessonId, language, onOpen }: LessonPathProps) {
  const columns = usePathColumns();
  const nextStone = useRef<HTMLLIElement>(null);
  const numbers = new Map(
    islandLessons(island).map((lesson, index) => [lesson.lessonId, index + 1]),
  );

  useLayoutEffect(() => {
    nextStone.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [nextLessonId]);

  return (
    <div className="flex flex-col gap-3">
      {island.levels.map((level) => {
        const count = level.lessons.length;
        const rows = pathRows(count, columns);
        return (
          <section key={level.id}>
            <h2 className="px-2 pb-3 font-heading text-[1.6rem] font-semibold leading-tight">
              {localize(level.title, language)}
            </h2>
            <div className="relative">
              <svg
                aria-hidden="true"
                viewBox={`0 0 ${columns * COLUMN_WIDTH} ${rows * ROW_HEIGHT}`}
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full text-island-math"
              >
                <path
                  d={pathLine(count, columns)}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray="1 20"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <ol
                className="relative grid"
                style={{
                  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                  gridAutoRows: ROW_HEIGHT,
                }}
              >
                {level.lessons.map((lesson, index) => {
                  const { lessonId } = lesson;
                  const { row, column } = pathSpot(index, columns);
                  const isNext = lessonId === nextLessonId;
                  return (
                    <li
                      key={lessonId}
                      ref={isNext ? nextStone : undefined}
                      className="px-1.5"
                      style={{
                        gridRow: row + 1,
                        gridColumn: column + 1,
                        paddingTop: stoneDrop(index),
                      }}
                    >
                      <LessonStone
                        number={numbers.get(lessonId) ?? index + 1}
                        title={localize(lesson.title, language)}
                        stars={progress[lessonId]?.bestStars ?? 0}
                        finished={Boolean(progress[lessonId]?.completedAt)}
                        isNext={isNext}
                        nunuSide={column === 0 ? 'right' : 'left'}
                        onOpen={() => onOpen(lessonId)}
                      />
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>
        );
      })}
    </div>
  );
}
