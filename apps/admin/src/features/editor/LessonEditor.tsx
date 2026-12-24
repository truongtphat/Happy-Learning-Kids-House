import { DEFAULT_LANGUAGE, taughtLanguage } from '@dreamylearn/language';
import type { ActivityType } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { Notice } from '../../shared/ui/Notice';
import { ActivityEditor } from './ActivityEditor';
import { ActivityOutline, type EditorSection } from './ActivityOutline';
import { AdvicePanel } from './AdvicePanel';
import { ChecksPanel } from './ChecksPanel';
import {
  addActivity,
  type LessonDraft,
  moveActivity,
  removeActivity,
  updateActivity,
} from './draft-ops';
import { focusField } from './field-focus';
import type { LessonCheck } from './lesson-checks';
import { LessonLanguageContext } from './lesson-language';
import { MetadataForm } from './MetadataForm';
import { useValidationIssues } from './use-validation';

type EditorView = 'form' | 'json';

interface LessonEditorProps {
  draft: LessonDraft;
  onChange: (draft: LessonDraft) => void;
  onSave: (draft: LessonDraft) => void;
  onSubmitForReview: () => void;
  hasUnsavedChanges: boolean;
  busy: boolean;
  readOnly: boolean;
  canEditJson?: boolean;
  /** Title and status, at the start of the bar. */
  heading?: ReactNode;
  /** More buttons, at the end of the bar. */
  actions?: ReactNode;
  /** Messages under the bar. */
  messages?: ReactNode;
  /** Third column on wide screens; gets the id of the chosen activity. */
  renderPreview?: (activityId: string | undefined) => ReactNode;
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
  canEditJson = false,
  heading,
  actions,
  messages,
  renderPreview,
}: LessonEditorProps) {
  const { t } = useTranslation();
  const checks = useValidationIssues(draft);
  const formRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<EditorView>('form');
  const [section, setSection] = useState<EditorSection>('details');
  const [fieldToFocus, setFieldToFocus] = useState<{ field: string }>();
  const [jsonText, setJsonText] = useState('');
  const [jsonErrorKey, setJsonErrorKey] = useState<string>();

  const taught = taughtLanguage(draft.island ?? '', draft.contentLanguage);
  const activities = draft.activities ?? [];
  const activityIndex =
    section === 'details'
      ? -1
      : activities.findIndex((activity) => activity.id === section.activityId);
  const activity = activities[activityIndex];
  const submitBlockedKey =
    checks.length > 0
      ? 'editor.submitBlocked'
      : hasUnsavedChanges
        ? 'editor.submitUnsaved'
        : undefined;

  // Runs after the chosen form is on the screen.
  useEffect(() => {
    if (fieldToFocus && formRef.current) focusField(formRef.current, fieldToFocus.field);
  }, [fieldToFocus]);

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

  function openCheck(check: LessonCheck) {
    const target = activities[check.activityIndex ?? -1];
    setSection(target ? { activityId: target.id } : 'details');
    // A new object each time, so the same check can be opened twice.
    setFieldToFocus({ field: check.field });
  }

  function add(type: ActivityType) {
    const next = addActivity(draft, type);
    const added = next.activities?.at(-1);
    onChange(next);
    if (!added) return;
    setSection({ activityId: added.id });
    setFieldToFocus({ field: 'prompt' });
  }

  function remove(activityId: string) {
    const neighbor = activities[activityIndex + 1] ?? activities[activityIndex - 1];
    onChange(removeActivity(draft, activityId));
    setSection(neighbor ? { activityId: neighbor.id } : 'details');
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        {heading}
        {canEditJson ? (
          <Button
            size="compact"
            variant="ghost"
            onClick={() => switchView(view === 'form' ? 'json' : 'form')}
          >
            {view === 'form' ? t('editor.views.json') : t('editor.views.form')}
          </Button>
        ) : null}
        {readOnly ? null : (
          <>
            <p role="status" className="text-ink-soft">
              {hasUnsavedChanges
                ? t('editor.state.unsaved')
                : checks.length > 0
                  ? t('editor.state.saved')
                  : t('editor.state.ready')}
            </p>
            <Button
              size="compact"
              variant="secondary"
              onClick={() => onSave(draft)}
              disabled={busy || jsonErrorKey !== undefined}
            >
              {t('lessons.saveDraft')}
            </Button>
            <Button
              size="compact"
              onClick={onSubmitForReview}
              disabled={busy || submitBlockedKey !== undefined}
              title={submitBlockedKey ? t(submitBlockedKey) : undefined}
            >
              {t('lessons.actions.submitForReview')}
            </Button>
          </>
        )}
        {actions}
      </div>
      {messages}
      {jsonErrorKey ? <Notice tone="error">{t(jsonErrorKey)}</Notice> : null}

      {view === 'json' ? (
        <>
          <ChecksPanel checks={checks} />
          <label className="flex flex-col gap-2">
            {t('lessons.contentLabel')}
            <textarea
              className={`${INPUT_CLASSES} min-h-[60dvh] font-mono`}
              value={jsonText}
              disabled={readOnly}
              onChange={(event) => handleJsonChange(event.target.value)}
            />
          </label>
        </>
      ) : (
        <div
          className={`grid items-start gap-5 ${renderPreview ? 'min-[1200px]:grid-cols-[13rem_minmax(0,1fr)_21rem]' : 'min-[1200px]:grid-cols-[13rem_minmax(0,1fr)]'}`}
        >
          <div className="min-[1200px]:sticky min-[1200px]:top-4 min-[1200px]:max-h-[calc(100dvh-2rem)] min-[1200px]:overflow-y-auto">
            <ActivityOutline
              activities={activities}
              checks={checks}
              section={section}
              readOnly={readOnly}
              onSelect={setSection}
              onAdd={add}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <ChecksPanel checks={checks} onOpen={openCheck} />
            <AdvicePanel draft={draft} />
            <div
              ref={formRef}
              tabIndex={-1}
              className="flex flex-col gap-5 rounded-[var(--radius-card)] border border-border bg-card p-5"
            >
              <LessonLanguageContext value={taught ?? DEFAULT_LANGUAGE}>
                {activity ? (
                  <ActivityEditor
                    key={activity.id}
                    activity={activity}
                    index={activityIndex}
                    count={activities.length}
                    readOnly={readOnly}
                    onMove={(direction) => onChange(moveActivity(draft, activity.id, direction))}
                    onRemove={() => remove(activity.id)}
                    onUpdate={(patch) => onChange(updateActivity(draft, activity.id, patch))}
                  />
                ) : (
                  <MetadataForm draft={draft} onChange={onChange} readOnly={readOnly} />
                )}
              </LessonLanguageContext>
            </div>
          </div>
          {renderPreview ? (
            <div className="min-[1200px]:sticky min-[1200px]:top-4">
              {renderPreview(activity?.id)}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
