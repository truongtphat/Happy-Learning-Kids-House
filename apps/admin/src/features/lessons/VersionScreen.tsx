import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { Button, Icon, ToolIcon } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams } from 'react-router';

import { Notice } from '../../shared/ui/Notice';
import { useWideScreen } from '../../shared/ui/use-wide-screen';
import type { LessonDraft } from '../editor/draft-ops';
import { LessonEditor } from '../editor/LessonEditor';
import { useUnsavedChangesGuard } from '../editor/use-unsaved-changes-guard';
import { MadeWith } from '../inbox/MadeWith';
import { LivePreview } from '../preview/LivePreview';
import { openPreview } from '../preview/open-preview';
import { createPictureLoader } from '../preview/preview-pictures';
import { useSceneOfLesson } from '../scenes/use/use-scene-of-lesson';
import { useSession } from '../session/session';
import type { ContentProblem, StaffResult } from '../session/staff-call';
import { ContentProblemList } from './ContentProblemList';
import {
  availableActions,
  canCreateDraft,
  canEditContent,
  type LessonAction,
  type LessonStatus,
} from './lesson-actions';
import { useCurrentStaffId, useLesson, useVersion } from './lesson-hooks';
import { readBackTo } from './lesson-list-address';
import {
  CHANGED_SINCE,
  createDraft,
  getVersion,
  isStatus,
  type LessonDetail,
  type LessonTransitionTarget,
  type LessonVersion,
  saveContent,
  transitionVersion,
} from './lessons-api';
import { ReviewDetails } from './review/ReviewDetails';
import { PublishDialog, SendBackDialog } from './ReviewDialogs';
import { StatusBadge } from './StatusBadge';

const ACTION_TARGETS: Record<LessonAction, LessonTransitionTarget> = {
  submitForReview: 'in_review',
  requestChanges: 'draft',
  publish: 'published',
  archive: 'archived',
};

const DONE_KEYS: Partial<Record<LessonAction, string>> = {
  submitForReview: 'editor.done.sent',
  requestChanges: 'editor.done.sentBack',
  publish: 'editor.done.published',
};

const ACTION_LABEL_KEYS: Record<LessonAction, string> = {
  submitForReview: 'lessons.actions.submitForReview',
  requestChanges: 'lessons.actions.requestChanges',
  publish: 'lessons.actions.publish',
  archive: 'lessons.actions.archive',
};

export function VersionScreen() {
  const { lessonId = '', version = '' } = useParams();
  // Starts over for each version: "New draft" stays on this route, and must not show the old content.
  return (
    <LoadedVersion
      key={`${lessonId}/${version}`}
      lessonId={lessonId}
      versionNumber={Number(version)}
    />
  );
}

type LoadedVersionProps = { lessonId: string; versionNumber: number };

function LoadedVersion({ lessonId, versionNumber }: LoadedVersionProps) {
  const { t } = useTranslation();
  const session = useSession();
  const role = session.status === 'signedIn' ? session.role : '';
  const [versionState, reloadVersion] = useVersion(lessonId, versionNumber);
  const [staffState] = useCurrentStaffId();
  const [lessonState, reloadLesson] = useLesson(lessonId);

  if (versionState.status === 'loading' || staffState.status === 'loading') {
    return <p role="status">{t('lessons.loading')}</p>;
  }
  if (versionState.status === 'failed') {
    return <Notice tone="error">{t(versionState.errorKey)}</Notice>;
  }
  if (staffState.status === 'failed') {
    return <Notice tone="error">{t(staffState.errorKey)}</Notice>;
  }

  return (
    <VersionBody
      lessonId={lessonId}
      versionNumber={versionNumber}
      version={versionState.data}
      role={role}
      currentStaffId={staffState.data}
      lesson={lessonState.status === 'ready' ? lessonState.data : undefined}
      onChanged={() => {
        reloadVersion();
        reloadLesson();
      }}
    />
  );
}

interface VersionBodyProps {
  lessonId: string;
  versionNumber: number;
  version: LessonVersion;
  role: string;
  currentStaffId: string;
  /** Only adds the title and whether a newer version exists; the editor works without it. */
  lesson: LessonDetail | undefined;
  onChanged: () => void;
}

function VersionBody({
  lessonId,
  versionNumber,
  version,
  role,
  currentStaffId,
  lesson,
  onChanged,
}: VersionBodyProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [draft, setDraft] = useState<LessonDraft>(() => version.content as LessonDraft);
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(version.content));
  const [openDialog, setOpenDialog] = useState<'publish' | 'requestChanges'>();
  // Publishing names exactly the content that is on the screen.
  const [shownHash, setShownHash] = useState(version.contentHash);
  const [errorKey, setErrorKey] = useState<string>();
  const [problems, setProblems] = useState<ContentProblem[]>([]);
  const [doneKey, setDoneKey] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [loadPictures] = useState(() => createPictureLoader(version.pictures));
  const scene = useSceneOfLesson(lessonId, lesson?.levelId, role === 'admin');
  const isWideScreen = useWideScreen();
  const kidsOrigin = import.meta.env.VITE_KIDS_ORIGIN ?? '';
  const showsLivePreview = isWideScreen && kidsOrigin !== '';
  const hasUnsavedChanges = JSON.stringify(draft) !== savedJson;
  useUnsavedChangesGuard(hasUnsavedChanges);

  if (!isStatus(version.status)) return <Notice tone="error">{t('errors.generic')}</Notice>;

  const status: LessonStatus = version.status;
  const isAuthor = version.authorId === currentStaffId;
  const editable = canEditContent(role, status, isAuthor);
  // Submitting for review stays in the editor, where it is blocked while the draft has problems.
  const actions = availableActions(role, status, isAuthor).filter(
    (action) => action !== 'submitForReview',
  );
  const isLatest = lesson?.versions.every((other) => Number(other.version) <= versionNumber);
  const canStartDraft =
    canCreateDraft(role) && isLatest && (status === 'published' || status === 'archived');

  async function run(call: () => Promise<StaffResult<unknown>>, successKey?: string) {
    setBusy(true);
    setErrorKey(undefined);
    setProblems([]);
    setDoneKey(undefined);
    const result = await call();
    setBusy(false);
    if (result.ok) {
      setDoneKey(successKey);
      onChanged();
    } else {
      setErrorKey(result.errorKey);
      setProblems(result.problems ?? []);
      if (result.errorKey === CHANGED_SINCE) await showNewest();
    }
  }

  async function showNewest() {
    const newest = await getVersion(lessonId, versionNumber);
    if (!newest.ok) return;
    show(newest.data);
    onChanged();
  }

  function show(newest: LessonVersion) {
    setDraft(newest.content as LessonDraft);
    setSavedJson(JSON.stringify(newest.content));
    setShownHash(newest.contentHash);
  }

  function saveDraft(nextDraft: LessonDraft) {
    void run(async () => {
      const result = await saveContent(lessonId, versionNumber, nextDraft);
      if (result.ok) {
        setSavedJson(JSON.stringify(nextDraft));
        setShownHash(result.data.contentHash);
      }
      return result;
    }, 'editor.done.saved');
  }

  function transition(action: LessonAction, note?: string) {
    setOpenDialog(undefined);
    void run(
      () =>
        transitionVersion(lessonId, versionNumber, ACTION_TARGETS[action], {
          note,
          contentHash: action === 'publish' ? shownHash : undefined,
        }),
      DONE_KEYS[action],
    );
  }

  function start(action: LessonAction) {
    if (action === 'publish' || action === 'requestChanges') setOpenDialog(action);
    else transition(action);
  }

  async function startDraft() {
    setBusy(true);
    setErrorKey(undefined);
    const result = await createDraft(lessonId);
    setBusy(false);
    if (result.ok) {
      void navigate(`/lessons/${lessonId}/versions/${result.data.version}`, {
        state: location.state,
      });
    } else setErrorKey(result.errorKey);
  }

  const versionLabel = t('lessons.versionLabel', { version: versionNumber });

  return (
    <>
      <LessonEditor
        draft={draft}
        onChange={(next) => {
          setDraft(next);
          setDoneKey(undefined);
        }}
        onSave={saveDraft}
        onSubmitForReview={() => transition('submitForReview')}
        hasUnsavedChanges={hasUnsavedChanges}
        busy={busy}
        readOnly={!editable}
        canEditJson={role === 'admin'}
        heading={
          <div className="flex min-w-0 flex-1 basis-80 items-center gap-2">
            <Link
              to={readBackTo(location.state)}
              aria-label={t('lessons.backToList')}
              title={t('lessons.backToList')}
              className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-surface-muted focus-visible:outline-3 focus-visible:outline-primary"
            >
              <Icon name="back" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-heading text-xl leading-tight font-semibold">
                {lesson ? localize(lesson.title, language) : versionLabel}
              </h1>
              <Link
                to={`/lessons/${lessonId}`}
                title={t('lessons.backToVersions')}
                className="inline-flex min-h-11 items-center underline"
              >
                {versionLabel}
              </Link>
            </div>
            <StatusBadge status={status} />
          </div>
        }
        actions={
          <>
            {showsLivePreview ? null : (
              <Button
                size="compact"
                variant="secondary"
                icon={<Icon name="play" size={20} />}
                disabled={!kidsOrigin}
                onClick={() => openPreview(kidsOrigin, draft, loadPictures([draft, scene]), scene)}
              >
                {t('lessons.previewButton')}
              </Button>
            )}
            {canStartDraft ? (
              <Button
                size="compact"
                icon={<ToolIcon name="pencil" size={20} />}
                disabled={busy}
                onClick={() => void startDraft()}
              >
                {t('lessons.newDraft')}
              </Button>
            ) : null}
            {actions.map((action) => (
              <Button
                key={action}
                size="compact"
                variant={action === 'publish' ? 'primary' : 'secondary'}
                disabled={busy}
                onClick={() => start(action)}
              >
                {t(ACTION_LABEL_KEYS[action])}
              </Button>
            ))}
          </>
        }
        renderPreview={
          showsLivePreview
            ? (activityId) => (
                <LivePreview
                  kidsOrigin={kidsOrigin}
                  content={draft}
                  activityId={activityId}
                  scene={scene}
                  loadPictures={loadPictures}
                />
              )
            : undefined
        }
        messages={
          <>
            {errorKey ? (
              <Notice tone="error">
                <p>{t(errorKey)}</p>
                <ContentProblemList problems={problems} />
              </Notice>
            ) : null}
            {doneKey ? <Notice tone="success">{t(doneKey)}</Notice> : null}
            {status === 'in_review' && actions.length > 0 && showsLivePreview ? (
              <p>{t('editor.review.intro')}</p>
            ) : null}
            {status === 'in_review' && version.reviewNotes.length > 0 ? (
              <Notice tone="warning">
                <p>{t('editor.review.pleaseCheck')}</p>
                <ContentProblemList problems={version.reviewNotes} />
              </Notice>
            ) : null}
            {version.madeWith ? (
              <p className="text-ink-soft">
                <MadeWith tool={version.madeWith} person={version.madeBy} />
              </p>
            ) : null}
            {status === 'in_review' ? (
              <ReviewDetails lessonId={lessonId} version={version} content={draft} />
            ) : null}
            {status === 'draft' && version.reviewNote ? (
              <Notice tone="warning">
                {t('editor.done.sentBack')}: {version.reviewNote}
              </Notice>
            ) : null}
          </>
        }
      />
      {openDialog === 'publish' ? (
        <PublishDialog
          onConfirm={() => transition('publish')}
          onCancel={() => setOpenDialog(undefined)}
        />
      ) : null}
      {openDialog === 'requestChanges' ? (
        <SendBackDialog
          onConfirm={(note) => transition('requestChanges', note)}
          onCancel={() => setOpenDialog(undefined)}
        />
      ) : null}
    </>
  );
}
