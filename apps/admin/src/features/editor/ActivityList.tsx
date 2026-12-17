import type { Activity, ActivityType } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ACTIVITY_TYPES, DEFAULT_ACTIVITY_TYPE } from './activity-defaults';
import { ActivityCard } from './ActivityCard';
import type { MoveDirection } from './draft-ops';

interface ActivityListProps {
  activities: Activity[];
  readOnly: boolean;
  onAdd: (type: ActivityType) => void;
  onMove: (activityId: string, direction: MoveDirection) => void;
  onRemove: (activityId: string) => void;
  onUpdate: (activityId: string, patch: Partial<Activity>) => void;
}

export function ActivityList({
  activities,
  readOnly,
  onAdd,
  onMove,
  onRemove,
  onUpdate,
}: ActivityListProps) {
  const { t } = useTranslation();
  const [newType, setNewType] = useState<ActivityType>(DEFAULT_ACTIVITY_TYPE);
  const typeSelectId = useId();

  return (
    <section aria-labelledby="editor-activities-heading" className="flex flex-col gap-4">
      <h2 id="editor-activities-heading" className="font-heading text-2xl">
        {t('editor.activities.title')}
      </h2>
      {activities.length === 0 ? (
        <p className="text-base text-ink-soft">{t('editor.activities.empty')}</p>
      ) : null}
      <ol className="flex flex-col gap-4">
        {activities.map((activity, index) => (
          <ActivityCard
            key={activity.id}
            activity={activity}
            index={index}
            count={activities.length}
            readOnly={readOnly}
            onMove={onMove}
            onRemove={onRemove}
            onUpdate={onUpdate}
          />
        ))}
      </ol>
      {readOnly ? null : (
        <div className="flex flex-wrap items-end gap-3">
          <label htmlFor={typeSelectId} className="flex flex-col gap-1 text-base">
            {t('editor.activities.addType')}
            <select
              id={typeSelectId}
              className="rounded-md border border-border p-2 text-base"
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
          <Button variant="secondary" onClick={() => onAdd(newType)}>
            {t('editor.activities.add')}
          </Button>
        </div>
      )}
    </section>
  );
}
