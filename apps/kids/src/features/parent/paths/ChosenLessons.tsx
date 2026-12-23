import { Button, Icon } from '@dreamylearn/ui';
import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { moveLesson, type MoveStep, removeLesson } from './path-draft';

type ChosenLessonsProps = {
  lessonIds: string[];
  titleOf: (lessonId: string) => string;
  onChange: (lessonIds: string[]) => void;
};

type RowAction = 'up' | 'down' | 'remove';
type FocusTarget = { lessonId: string; action: RowAction };

const ROW_BUTTON =
  'grid size-12 shrink-0 place-items-center rounded-xl text-primary focus-visible:outline-3 focus-visible:outline-primary disabled:text-border';

/** Moved with buttons, so it works by touch, keyboard and screen reader alike. */
export function ChosenLessons({ lessonIds, titleOf, onChange }: ChosenLessonsProps) {
  const { t } = useTranslation();
  const list = useRef<HTMLOListElement>(null);
  const [announcement, setAnnouncement] = useState('');
  const focusTarget = useRef<FocusTarget>(undefined);

  // A row that changes its place loses the focus, and a removed one takes it along.
  useLayoutEffect(() => {
    const target = focusTarget.current;
    focusTarget.current = undefined;
    if (!target) return;
    const row = [...(list.current?.children ?? [])].find(
      (item) => item instanceof HTMLElement && item.dataset.lesson === target.lessonId,
    );
    const wanted = row?.querySelector<HTMLButtonElement>(`[data-action="${target.action}"]`);
    // At an end of the list that direction is used up.
    const button = wanted?.disabled
      ? row?.querySelector<HTMLButtonElement>('[data-action]:not(:disabled)')
      : wanted;
    button?.focus();
  }, [lessonIds]);

  function move(lessonId: string, step: MoveStep) {
    const moved = moveLesson(lessonIds, lessonId, step);
    focusTarget.current = { lessonId, action: step < 0 ? 'up' : 'down' };
    setAnnouncement(
      t('paths.moved', { lesson: titleOf(lessonId), position: moved.indexOf(lessonId) + 1 }),
    );
    onChange(moved);
  }

  function remove(lessonId: string) {
    const index = lessonIds.indexOf(lessonId);
    const neighbour = lessonIds[index + 1] ?? lessonIds[index - 1];
    if (neighbour) focusTarget.current = { lessonId: neighbour, action: 'remove' };
    onChange(removeLesson(lessonIds, lessonId));
  }

  return (
    <>
      <ol
        ref={list}
        aria-label={t('paths.inPath')}
        className="flex flex-col divide-y divide-border"
      >
        {lessonIds.map((lessonId, index) => {
          const title = titleOf(lessonId);
          return (
            <li
              key={lessonId}
              data-lesson={lessonId}
              className="flex flex-wrap items-center justify-end gap-x-1 py-1 sm:flex-nowrap"
            >
              <span className="w-8 shrink-0 text-ink-soft">{index + 1}.</span>
              <span className="min-w-0 grow basis-[calc(100%-2.25rem)] break-words pt-1 leading-snug sm:basis-0 sm:pt-0">
                {title}
              </span>
              <button
                type="button"
                data-action="up"
                aria-label={`${t('paths.moveUp')}: ${title}`}
                title={t('paths.moveUp')}
                disabled={index === 0}
                className={ROW_BUTTON}
                onClick={() => move(lessonId, -1)}
              >
                <Icon name="back" className="rotate-90" />
              </button>
              <button
                type="button"
                data-action="down"
                aria-label={`${t('paths.moveDown')}: ${title}`}
                title={t('paths.moveDown')}
                disabled={index === lessonIds.length - 1}
                className={ROW_BUTTON}
                onClick={() => move(lessonId, 1)}
              >
                <Icon name="back" className="-rotate-90" />
              </button>
              <Button
                size="sm"
                variant="ghost"
                data-action="remove"
                aria-label={`${t('paths.remove')}: ${title}`}
                className="shrink-0 px-3!"
                onClick={() => remove(lessonId)}
              >
                {t('paths.remove')}
              </Button>
            </li>
          );
        })}
      </ol>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
