import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession } from '../session/session';
import {
  availableActions,
  canEditContent,
  type LessonAction,
  type LessonStatus,
} from './lesson-actions';
import { useCurrentStaffId, useVersion } from './lesson-hooks';
import {
  isStatus,
  type LessonTransitionTarget,
  type LessonVersion,
  saveContent,
  transitionVersion,
} from './lessons-api';
import { StatusBadge } from './StatusBadge';

const ACTION_TARGETS: Record<LessonAction, LessonTransitionTarget> = {
  submitForReview: 'in_review',
  requestChanges: 'draft',
  publish: 'published',
  archive: 'archived',
};

const ACTION_LABEL_KEYS: Record<LessonAction, string> = {
  submitForReview: 'lessons.actions.submitForReview',
  requestChanges: 'lessons.actions.requestChanges',
  publish: 'lessons.actions.publish',
  archive: 'lessons.actions.archive',
};

export function VersionScreen() {
  const { lessonId = '', version = '' } = useParams();
  const { t } = useTranslation();
  const session = useSession();
  const role = session.status === 'signedIn' ? session.role : '';
  const versionNumber = Number(version);
  const [versionState, reloadVersion] = useVersion(lessonId, versionNumber);
  const [staffState] = useCurrentStaffId();

  if (versionState.status === 'loading' || staffState.status === 'loading') {
    return <p role="status">{t('lessons.loading')}</p>;
  }
  if (versionState.status === 'failed') {
    return (
      <p role="alert" className="text-retry">
        {t(versionState.errorKey)}
      </p>
    );
  }
  if (staffState.status === 'failed') {
    return (
      <p role="alert" className="text-retry">
        {t(staffState.errorKey)}
      </p>
    );
  }

  return (
    <VersionBody
      lessonId={lessonId}
      versionNumber={versionNumber}
      version={versionState.data}
      role={role}
      currentStaffId={staffState.data}
      onChanged={reloadVersion}
    />
  );
}

interface VersionBodyProps {
  lessonId: string;
  versionNumber: number;
  version: LessonVersion;
  role: string;
  currentStaffId: string;
  onChanged: () => void;
}

function VersionBody({
  lessonId,
  versionNumber,
  version,
  role,
  currentStaffId,
  onChanged,
}: VersionBodyProps) {
  const { t } = useTranslation();
  const [draftText, setDraftText] = useState(() => JSON.stringify(version.content, null, 2));
  const [note, setNote] = useState('');
  const [errorKey, setErrorKey] = useState<string>();
  const [busy, setBusy] = useState(false);

  if (!isStatus(version.status)) {
    return (
      <p role="alert" className="text-retry">
        {t('errors.generic')}
      </p>
    );
  }
  const status: LessonStatus = version.status;
  const isAuthor = version.authorId === currentStaffId;
  const editable = canEditContent(role, status, isAuthor);
  const actions = availableActions(role, status, isAuthor);

  async function run(call: () => Promise<{ ok: true } | { ok: false; errorKey: string }>) {
    setBusy(true);
    setErrorKey(undefined);
    const result = await call();
    setBusy(false);
    if (result.ok) onChanged();
    else setErrorKey(result.errorKey);
  }

  function saveDraft() {
    let content: unknown;
    try {
      content = JSON.parse(draftText);
    } catch {
      setErrorKey('lessons.invalidJson');
      return;
    }
    if (typeof content !== 'object' || content === null || Array.isArray(content)) {
      setErrorKey('lessons.errors.invalidContent');
      return;
    }
    void run(() => saveContent(lessonId, versionNumber, content));
  }

  function transition(action: LessonAction) {
    const requestNote = action === 'requestChanges' ? note.trim() : undefined;
    void run(() => transitionVersion(lessonId, versionNumber, ACTION_TARGETS[action], requestNote));
  }

  return (
    <section className="flex flex-col gap-6">
      <Link className="underline" to={`/lessons/${lessonId}`}>
        {t('lessons.backToVersions')}
      </Link>
      <h1 className="font-heading text-3xl">
        {t('lessons.versionLabel', { version: versionNumber })}
      </h1>
      <StatusBadge status={status} />

      {editable ? (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-2 text-base">
            {t('lessons.contentLabel')}
            <textarea
              className="min-h-64 rounded-md border border-border p-3 font-mono text-base"
              value={draftText}
              onChange={(event) => setDraftText(event.target.value)}
            />
          </label>
          <div>
            <Button onClick={saveDraft} disabled={busy}>
              {t('lessons.saveDraft')}
            </Button>
          </div>
        </div>
      ) : (
        <pre className="overflow-x-auto rounded-md border border-border p-3 text-base">
          {JSON.stringify(version.content, null, 2)}
        </pre>
      )}

      {actions.includes('requestChanges') ? (
        <label className="flex flex-col gap-2 text-base">
          {t('lessons.noteLabel')}
          <textarea
            className="min-h-24 rounded-md border border-border p-3 text-base"
            maxLength={2000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
      ) : null}

      {actions.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          {actions.map((action) => (
            <Button
              key={action}
              variant={action === 'publish' ? 'primary' : 'secondary'}
              disabled={busy || (action === 'requestChanges' && note.trim() === '')}
              onClick={() => transition(action)}
            >
              {t(ACTION_LABEL_KEYS[action])}
            </Button>
          ))}
        </div>
      ) : null}

      {errorKey ? (
        <p role="alert" className="text-retry">
          {t(errorKey)}
        </p>
      ) : null}
    </section>
  );
}
