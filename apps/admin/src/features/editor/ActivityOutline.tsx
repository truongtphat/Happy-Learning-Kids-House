import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import type { Activity, ActivityType } from '@dreamylearn/lesson-schema';
import { Button, ToolIcon } from '@dreamylearn/ui';
import { type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { ACTIVITY_TYPES, DEFAULT_ACTIVITY_TYPE } from './activity-defaults';
import type { LessonCheck } from './lesson-checks';

/** The part of the lesson being edited: its details, or one activity by id. */
export type EditorSection = 'details' | { activityId: string };

interface ActivityOutlineProps {
  activities: Activity[];
  checks: LessonCheck[];
  section: EditorSection;
  readOnly: boolean;
  onSelect: (section: EditorSection) => void;
  onAdd: (type: ActivityType) => void;
}

/** A column on wide screens; below 1200 px a row of steps with only the numbers visible. */
export function ActivityOutline({
  activities,
  checks,
  section,
  readOnly,
  onSelect,
  onAdd,
}: ActivityOutlineProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [newType, setNewType] = useState<ActivityType>(DEFAULT_ACTIVITY_TYPE);
  const typeSelectId = useId();
  const problemsAt = (index?: number) =>
    checks.filter((check) => check.activityIndex === index).length;

  return (
    <nav aria-labelledby="editor-activities-heading" className="flex flex-col gap-3">
      <h2 id="editor-activities-heading" className="font-heading text-lg font-semibold">
        {t('editor.activities.title')}
      </h2>
      <ol className="flex flex-wrap gap-1 min-[1200px]:flex-col">
        <li>
          <OutlineEntry
            mark={<ToolIcon name="book" size={18} />}
            title={t('editor.metadata.title')}
            problems={problemsAt()}
            current={section === 'details'}
            onSelect={() => onSelect('details')}
          />
        </li>
        {activities.map((activity, index) => (
          <li key={activity.id}>
            <OutlineEntry
              mark={index + 1}
              title={
                localize(activity.prompt, language) ||
                activity.prompt?.en ||
                t('editor.activities.item', { number: index + 1 })
              }
              detail={t(`editor.activityTypes.${activity.type}`)}
              problems={problemsAt(index)}
              current={section !== 'details' && section.activityId === activity.id}
              onSelect={() => onSelect({ activityId: activity.id })}
            />
          </li>
        ))}
      </ol>
      {activities.length === 0 ? (
        <p className="text-ink-soft">{t('editor.activities.empty')}</p>
      ) : null}
      {readOnly ? null : (
        <div className="flex flex-wrap items-end gap-2">
          <label htmlFor={typeSelectId} className="flex flex-1 basis-44 flex-col gap-1">
            {t('editor.activities.addType')}
            <select
              id={typeSelectId}
              className={INPUT_CLASSES}
              value={newType}
              onChange={(event) => setNewType(event.target.value as ActivityType)}
            >
              {ACTIVITY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`editor.activityTypes.${type}`)}
                </option>
              ))}
            </select>
          </label>
          <Button
            size="compact"
            variant="secondary"
            icon={<ToolIcon name="plus" size={20} />}
            onClick={() => onAdd(newType)}
          >
            {t('editor.activities.add')}
          </Button>
        </div>
      )}
    </nav>
  );
}

interface OutlineEntryProps {
  mark: ReactNode;
  title: string;
  detail?: string;
  problems: number;
  current: boolean;
  onSelect: () => void;
}

function OutlineEntry({ mark, title, detail, problems, current, onSelect }: OutlineEntryProps) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      aria-current={current ? 'step' : undefined}
      onClick={onSelect}
      className="flex min-h-11 min-w-11 items-center gap-3 rounded-xl p-2 text-left hover:bg-surface-muted focus-visible:outline-3 focus-visible:outline-primary aria-[current=step]:bg-primary-soft min-[1200px]:w-full"
    >
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-card font-bold">
        {mark}
      </span>
      <span className="min-w-0 flex-1 max-[1199px]:sr-only">
        <span className="line-clamp-2 font-bold">{title}</span>
        {detail ? <span className="block text-ink-soft">{detail}</span> : null}
      </span>
      {problems > 0 ? (
        <span className="text-retry">
          <ToolIcon name="warn" size={20} />
          <span className="sr-only">{t('editor.state.problems', { count: problems })}</span>
        </span>
      ) : null}
    </button>
  );
}
