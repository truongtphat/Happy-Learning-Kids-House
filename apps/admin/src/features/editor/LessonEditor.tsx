import type { Activity, ActivityType } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { activityAnchorId } from './activity-anchor';
import { ActivityList } from './ActivityList';
import {
  addActivity,
  type LessonDraft,
  moveActivity,
  type MoveDirection,
  removeActivity,
  updateActivity,
} from './draft-ops';
import { MetadataForm } from './MetadataForm';
import { useValidationIssues } from './use-validation';
import { ValidationPanel } from './ValidationPanel';

type EditorView = 'form' | 'json';

interface LessonEditorProps {
  draft: LessonDraft;
  onChange: (draft: LessonDraft) => void;
  onSave: (draft: LessonDraft) => void;
  onSubmitForReview: () => void;
  hasUnsavedChanges: boolean;
  busy: boolean;
  readOnly: boolean;
}

function isPlainObject(value: unknown): value is LessonDraft {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function LessonEditor({
  draft,
  onChange,
  onSave,
  onSubmitForReview,
  hasUnsavedChanges,
  busy,
  readOnly,
}: LessonEditorProps) {
  const { t } = useTranslation();
  const issues = useValidationIssues(draft);
  const [view, setView] = useState<EditorView>('form');
  const [jsonText, setJsonText] = useState(() => JSON.stringify(draft, null, 2));
  const [jsonErrorKey, setJsonErrorKey] = useState<string>();

  const submitBlockedKey =
    issues.length > 0
      ? 'editor.submitBlocked'
      : hasUnsavedChanges
        ? 'editor.submitUnsaved'
        : undefined;
  const saveDisabled = busy || jsonErrorKey !== undefined;

  function switchView(next: EditorView) {
    if (next === 'form' && jsonErrorKey) return;
    if (next === 'json') setJsonText(JSON.stringify(draft, null, 2));
    setView(next);
  }

  // The JSON text is parsed on every change, so the draft object stays the single source of truth.
  function handleJsonChange(text: string) {
    setJsonText(text);
    try {
      const parsed: unknown = JSON.parse(text);
      if (!isPlainObject(parsed)) {
        setJsonErrorKey('lessons.errors.invalidContent');
        return;
      }
      setJsonErrorKey(undefined);
      onChange(parsed);
    } catch {
      setJsonErrorKey('lessons.invalidJson');
    }
  }

  function goToActivity(activityIndex: number) {
    const activity = draft.activities?.[activityIndex];
    if (!activity) return;
    const element = document.getElementById(activityAnchorId(activity.id));
    element?.scrollIntoView({ block: 'center' });
    element?.focus();
  }

  const activities = draft.activities ?? [];

  return (
    <section className="flex flex-col gap-6">
      <div className="flex justify-end">
        <Button variant="ghost" onClick={() => switchView(view === 'form' ? 'json' : 'form')}>
          {view === 'form' ? t('editor.views.json') : t('editor.views.form')}
        </Button>
      </div>

      {view === 'json' ? (
        <label className="flex flex-col gap-2 text-base">
          {t('lessons.contentLabel')}
          <textarea
            className="min-h-64 rounded-md border border-border p-3 font-mono text-base"
            value={jsonText}
            disabled={readOnly}
            onChange={(event) => handleJsonChange(event.target.value)}
          />
        </label>
      ) : (
        <>
          <MetadataForm draft={draft} onChange={onChange} readOnly={readOnly} />
          <ActivityList
            activities={activities}
            readOnly={readOnly}
            onAdd={(type: ActivityType) => onChange(addActivity(draft, type))}
            onMove={(activityId: string, direction: MoveDirection) =>
              onChange(moveActivity(draft, activityId, direction))
            }
            onRemove={(activityId: string) => onChange(removeActivity(draft, activityId))}
            onUpdate={(activityId: string, patch: Partial<Activity>) =>
              onChange(updateActivity(draft, activityId, patch))
            }
          />
        </>
      )}

      {jsonErrorKey ? (
        <p role="alert" className="text-retry">
          {t(jsonErrorKey)}
        </p>
      ) : null}

      <ValidationPanel issues={issues} onGoTo={view === 'form' ? goToActivity : undefined} />

      {readOnly ? null : (
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => onSave(draft)} disabled={saveDisabled}>
            {t('lessons.saveDraft')}
          </Button>
          <Button
            variant="secondary"
            onClick={onSubmitForReview}
            disabled={busy || submitBlockedKey !== undefined}
            title={submitBlockedKey ? t(submitBlockedKey) : undefined}
          >
            {t('lessons.actions.submitForReview')}
          </Button>
        </div>
      )}
    </section>
  );
}
