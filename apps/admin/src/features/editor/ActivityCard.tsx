import type { Activity } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { activityAnchorId } from './activity-anchor';
import { activityForms } from './activity-forms';
import { CommonActivityFields } from './CommonActivityFields';
import type { MoveDirection } from './draft-ops';
import { UnsupportedActivityForm } from './UnsupportedActivityForm';

interface ActivityCardProps {
  activity: Activity;
  index: number;
  count: number;
  readOnly: boolean;
  onMove: (activityId: string, direction: MoveDirection) => void;
  onRemove: (activityId: string) => void;
  onUpdate: (activityId: string, patch: Partial<Activity>) => void;
}

export function ActivityCard({
  activity,
  index,
  count,
  readOnly,
  onMove,
  onRemove,
  onUpdate,
}: ActivityCardProps) {
  const { t } = useTranslation();
  const Form = activityForms[activity.type] ?? UnsupportedActivityForm;

  function confirmRemove() {
    if (window.confirm(t('editor.activities.confirmRemove'))) onRemove(activity.id);
  }

  return (
    <li
      id={activityAnchorId(activity.id)}
      tabIndex={-1}
      className="flex flex-col gap-4 rounded-md border border-border p-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-heading text-xl">
          {t('editor.activities.item', { number: index + 1 })} ·{' '}
          {t(`editor.activityTypes.${activity.type}`)}
        </h3>
        {readOnly ? null : (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              disabled={index === 0}
              onClick={() => onMove(activity.id, 'up')}
            >
              {t('editor.activities.moveUp')}
            </Button>
            <Button
              variant="secondary"
              disabled={index === count - 1}
              onClick={() => onMove(activity.id, 'down')}
            >
              {t('editor.activities.moveDown')}
            </Button>
            <Button variant="ghost" onClick={confirmRemove}>
              {t('editor.activities.remove')}
            </Button>
          </div>
        )}
      </header>
      <CommonActivityFields
        activity={activity}
        readOnly={readOnly}
        onChange={(patch) => onUpdate(activity.id, patch)}
      />
      <Form
        activity={activity}
        readOnly={readOnly}
        onChange={(patch) => onUpdate(activity.id, patch)}
      />
    </li>
  );
}
