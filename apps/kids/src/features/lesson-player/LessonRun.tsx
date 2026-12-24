import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { BottomBar, Button, Icon, ProgressSteps } from '@dreamylearn/ui';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { drawnPose, poseUrl, preloadPictures } from '../../shared/ui/nunu';
import { dressedPoseUrls } from '../../shared/ui/nunu-outfit/outfit-layers';
import { getTemplate } from '../activities/registry';
import { useViews } from '../activities/use-views';
import { getLoadedView } from '../activities/views';
import { contentLanguage, useAudio } from '../audio';
import { countMetric } from '../metrics';
import { packFileUrl } from '../packs';
import { recordEvent } from '../progress';
import { completeLesson, type RewardSlug } from '../rewards';
import { useCelebration, useLessonScene } from '../scene';
import { isTimeUpNow } from '../time-limit';
import { CompletionView, useNextLesson } from './completion';
import { LeaveQuestion } from './LeaveQuestion';
import { LessonFrame } from './LessonFrame';
import { LessonLoadError } from './LessonLoadError';
import type { LoadedLesson } from './load-lesson';
import { poseFor, posesAhead } from './nunu-acting';
import { scoreLesson } from './scoring';
import { createSession, showHint } from './session';
import type { CheckResult } from './template';
import { useLessonClock } from './use-lesson-clock';

// A screen reader hears what the reaction means, not which pose shows it.
const NUNU_LABELS: Record<CheckResult, string> = {
  none: 'lesson.nunuLabel',
  correct: 'lesson.nunuHappy',
  retry: 'lesson.nunuCheering',
};

// persistProgress=false (lesson preview) plays the lesson without writing any progress or metrics.
export type LessonRunProps = LoadedLesson & {
  onExit: () => void;
  /** Without it the lesson end only offers the way back (demo and preview). */
  onNextLesson?: (lessonId: string) => void;
  /** Opened from the child's path: Next and the way back stay in it. */
  fromPath?: boolean;
  persistProgress?: boolean;
  /** Index of the first activity to play (preview). */
  startAt?: number;
  /** Addresses for files that are not in the lesson pack (preview). */
  fileUrls?: Readonly<Record<string, string>>;
  banner?: ReactNode;
};

/** Starts only when every question can be shown, so nothing is recorded for a lesson that cannot. */
export function LessonRun(props: LessonRunProps) {
  const views = useViews(props.pack.activities);
  if (views === 'loading') return <>{props.banner}</>;
  if (views === 'error') return <LessonLoadError canRestart />;
  return <RunningLesson {...props} />;
}

function RunningLesson({
  lessonRef,
  pack,
  sceneRef,
  placeInLevel = 0,
  onExit,
  onNextLesson,
  fromPath = false,
  persistProgress = true,
  startAt = 0,
  fileUrls,
  banner,
}: LessonRunProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const uiLanguage = useLanguage();
  const content = contentLanguage(pack.island, uiLanguage, pack.contentLanguage);
  const assetUrl = useCallback(
    (file: string) => fileUrls?.[file] ?? packFileUrl(lessonRef, file),
    [lessonRef, fileUrls],
  );
  const { play: playAudio } = useAudio(assetUrl);

  const session = useMemo(
    () =>
      createSession(
        pack.activities,
        (index) => {
          const activity = pack.activities[index];
          return activity ? (getTemplate(activity.type)?.emptyAnswer(activity) ?? null) : null;
        },
        startAt,
      ),
    [pack, startAt],
  );
  const [state, dispatch] = useReducer(session.reduce, session.initial);
  const activity = pack.activities[state.activityIndex];
  const template = activity ? getTemplate(activity.type) : undefined;
  const loadedView = activity ? getLoadedView(activity.type) : undefined;
  const score = useMemo(
    () => scoreLesson(state.outcomes, pack.rewards),
    [state.outcomes, pack.rewards],
  );
  const nextLessonId = useNextLesson(pack.island, pack.lessonId, {
    enabled: onNextLesson !== undefined,
    inPath: fromPath,
  });
  const [askingToLeave, setAskingToLeave] = useState(false);
  const [newStickers, setNewStickers] = useState<readonly RewardSlug[]>([]);
  const completionSaved = useRef(false);
  const clock = useLessonClock();
  // Read at the Next tap without waiting: refreshed when an activity starts and when it is answered.
  const timeUpRef = useRef(false);

  useEffect(() => {
    if (!persistProgress) return;
    void isTimeUpNow().then((up) => {
      timeUpRef.current = up;
    });
  }, [persistProgress, state.activityIndex, state.result]);

  useEffect(() => {
    if (!persistProgress) return;
    countMetric({ name: 'lesson_start' });
    recordEvent({
      lessonId: pack.lessonId,
      lessonVersion: lessonRef.version,
      type: 'started',
      payload: {},
    }).catch(() => undefined);
  }, [pack.lessonId, lessonRef.version, persistProgress]);

  const lessonScene = useLessonScene(sceneRef);
  const outfit = lessonScene?.scene?.outfit;
  const isSceneSettled = !lessonScene || outfit !== undefined;
  const rightCount = placeInLevel + state.outcomes.length;
  const isCorrect = state.result === 'correct';
  const celebrating = useCelebration(isCorrect, activity?.id);

  useEffect(() => {
    if (!activity || !isSceneSettled) return;
    const poses = posesAhead(activity.type, rightCount).map(drawnPose);
    preloadPictures([
      ...poses.flatMap((pose) => (outfit ? dressedPoseUrls(pose, outfit) : [poseUrl(pose)])),
      poseUrl('stand'),
    ]);
  }, [activity, rightCount, outfit, isSceneSettled]);

  useEffect(() => {
    if (activity && !template) dispatch({ type: 'skip' });
  }, [activity, template]);

  useEffect(() => {
    if (activity) void playAudio(activity.promptAudio, content);
  }, [activity, playAudio, content]);

  useEffect(() => {
    if (!persistProgress || !state.finished || completionSaved.current) return;
    completionSaved.current = true;
    countMetric({ name: 'lesson_complete' });
    completeLesson({
      lessonId: pack.lessonId,
      lessonVersion: lessonRef.version,
      stars: score.stars,
      seconds: clock.take(),
    })
      .then(setNewStickers)
      .catch(() => undefined);
  }, [persistProgress, state.finished, pack.lessonId, lessonRef.version, score.stars, clock]);

  if (state.finished) {
    return (
      <CompletionView
        stars={score.stars}
        maxStars={pack.rewards.stars}
        newStickers={newStickers}
        backLabel={fromPath ? t('completion.continuePath') : t('completion.continue')}
        onBack={onExit}
        onNextLesson={onNextLesson && nextLessonId ? () => onNextLesson(nextLessonId) : undefined}
      />
    );
  }

  if (!activity || !template || !loadedView) return null;

  const isOwnWords = template.isOwnWords?.(activity) ?? false;

  function goNext() {
    const isLast = state.activityIndex >= pack.activities.length - 1;
    if (persistProgress && !isLast && timeUpRef.current) navigate('/time-up');
    else dispatch({ type: 'next', unscored: isOwnWords });
  }

  function check() {
    if (!activity || !template || state.result !== 'none') return;
    if (!template.isComplete(activity, state.answer)) return;
    const correct = template.isCorrect(activity, state.answer, content);
    dispatch({ type: 'check', correct });
    // Own words are neither counted nor recorded, not even that there was an answer.
    if (!persistProgress || isOwnWords) return;
    if (!correct) countMetric({ name: 'activity_retry', bucket: activity.type });
    recordEvent({
      lessonId: pack.lessonId,
      lessonVersion: lessonRef.version,
      activityId: activity.id,
      type: 'answered',
      payload: { correct, attempt: state.attempts + 1, seconds: clock.take() },
    }).catch(() => undefined);
  }

  const promptFiles = activity.promptAudio?.[content];
  const hasPromptAudio = promptFiles !== undefined && Object.keys(promptFiles).length > 0;
  const hint = showHint(state) ? activity.hint : undefined;
  const help =
    state.result === 'retry' ? template.retryHelp?.(activity, state.answer, content) : undefined;
  const pose = poseFor({
    activityType: activity.type,
    result: state.result,
    hintShown: hint !== undefined,
    rightCount,
    wrongCount: state.attempts,
  });

  const bottomBar =
    state.result === 'none' ? (
      <BottomBar
        action={
          <Button
            key="check"
            size="lg"
            icon={<Icon name="check" />}
            className="max-md:flex-1"
            disabled={!template.isComplete(activity, state.answer)}
            onClick={check}
          >
            {isOwnWords ? t('lesson.done') : t('lesson.check')}
          </Button>
        }
      />
    ) : (
      <BottomBar
        tone={state.result}
        message={
          isOwnWords ? (
            t('lesson.thankYou')
          ) : (
            <span lang={content}>{localize(activity.feedback[state.result], content)}</span>
          )
        }
        detail={
          help || hint ? (
            <>
              {help ? <>{t(`lesson.help.${help.kind}`, { ...help })} </> : null}
              {hint ? (
                <>
                  {t('lesson.hint')}: <span lang={content}>{localize(hint, content)}</span>
                </>
              ) : null}
            </>
          ) : undefined
        }
        action={
          isCorrect ? (
            <Button key="next" size="lg" icon={<Icon name="next" />} onClick={goNext} autoFocus>
              {t('lesson.next')}
            </Button>
          ) : undefined
        }
      />
    );

  return (
    <>
      <LessonFrame
        banner={banner}
        topBar={
          <>
            <Button
              variant="secondary"
              icon={<Icon name="back" />}
              // Leaves room for six steps beside it on a small phone, also in Vietnamese.
              className="whitespace-nowrap max-md:px-4"
              onClick={() => setAskingToLeave(true)}
            >
              {t('nav.back')}
            </Button>
            <ProgressSteps
              total={pack.activities.length}
              onPicture={lessonScene !== undefined}
              done={state.activityIndex + (isCorrect ? 1 : 0)}
              label={t('lesson.progress', {
                current: state.activityIndex + 1,
                total: pack.activities.length,
              })}
            />
          </>
        }
        nunu={{ pose: drawnPose(pose), label: t(NUNU_LABELS[state.result]), happy: isCorrect }}
        activityId={activity.id}
        lessonScene={lessonScene}
        celebrating={celebrating}
        question={{
          action: hasPromptAudio ? (
            <button
              type="button"
              aria-label={t('lesson.listen')}
              onClick={() => void playAudio(activity.promptAudio, content)}
              className="grid size-14 shrink-0 place-items-center rounded-full bg-primary-soft focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary md:size-16 short:size-14"
            >
              <Icon name="sound" size={32} />
            </button>
          ) : undefined,
          text: (
            <h1
              lang={content}
              className="text-balance font-heading text-[length:var(--text-prompt)] leading-tight lg:text-4xl lg:short:text-3xl sideways-phone:text-2xl"
            >
              {localize(activity.prompt, content)}
            </h1>
          ),
        }}
        bottomBar={bottomBar}
      >
        <loadedView.View
          key={activity.id}
          activity={activity}
          answer={state.answer}
          onAnswerChange={(answer) => dispatch({ type: 'answer', answer })}
          onSubmit={check}
          result={state.result}
          contentLanguage={content}
          uiLanguage={uiLanguage}
          assetUrl={assetUrl}
          playAudio={playAudio}
        />
      </LessonFrame>
      {askingToLeave ? (
        <LeaveQuestion onStay={() => setAskingToLeave(false)} onLeave={onExit} />
      ) : null}
    </>
  );
}
