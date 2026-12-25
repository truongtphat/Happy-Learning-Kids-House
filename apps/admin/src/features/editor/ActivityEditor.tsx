import type { Activity } from '@dreamylearn/lesson-schema';
import { ToolIcon } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { IconButton } from '../../shared/ui/IconButton';
import { activityForms } from './activity-forms';
import { FeedbackFields, PromptField, ThinkingPoseField } from './CommonActivityFields';
import type { MoveDirection } from './draft-ops';
import { UnsupportedActivityForm } from './UnsupportedActivityForm';

interface ActivityEditorProps {
  activity: Activity;
  index: number;
  count: number;
  readOnly: boolean;
  onMove: (direction: MoveDirection) => void;
  onRemove: () => void;
  onUpdate: (patch: Partial<Activity>) => void;
}

export function ActivityEditor({
  activity,
  index,
  count,
  readOnly,
  onMove,
  onRemove,
  onUpdate,
}: ActivityEditorProps) {
  const { t } = useTranslation();
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const Form = activityForms[activity.type] ?? UnsupportedActivityForm;

  return (
    <>
      <header className="flex items-center gap-1">
        <h2 className="flex-1 font-heading text-xl font-semibold">
          {t('editor.activities.item', { number: index + 1 })} ·{' '}
          {t(`editor.activityTypes.${activity.type}`)}
        </h2>
        {readOnly ? null : (
          <>
            <IconButton
              label={t('editor.activities.moveUp')}
              icon={<ToolIcon name="up" />}
              disabled={index === 0}
              onClick={() => onMove('up')}
            />
            <IconButton
              label={t('editor.activities.moveDown')}
              icon={<ToolIcon name="down" />}
              disabled={index === count - 1}
              onClick={() => onMove('down')}
            />
            <IconButton
              label={t('editor.activities.remove')}
              icon={<ToolIcon name="close" />}
              onClick={() => setConfirmingRemove(true)}
            />
          </>
        )}
      </header>
      <PromptField activity={activity} readOnly={readOnly} onChange={onUpdate} />
      <Form activity={activity} readOnly={readOnly} onChange={onUpdate} />
      <ThinkingPoseField activity={activity} readOnly={readOnly} onChange={onUpdate} />
      <FeedbackFields activity={activity} readOnly={readOnly} onChange={onUpdate} />
      {confirmingRemove ? (
        <ConfirmDialog
          title={t('editor.activities.confirmRemove')}
          confirmLabel={t('editor.activities.remove')}
          onConfirm={onRemove}
          onCancel={() => setConfirmingRemove(false)}
        />
      ) : null}
    </>
  );
}
