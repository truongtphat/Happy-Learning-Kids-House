import { Button, Icon, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import type { Language } from '../../shared/i18n/i18n';
import { localize } from '../../shared/i18n/localize';
import { NunuPicture } from '../../shared/ui/NunuPicture';
import { getTemplate } from '../activities/registry';
import { contentLanguage, useAudio } from '../audio';
import { countMetric } from '../metrics';
import { packFileUrl } from '../packs';
import { recordCompletion, recordEvent } from '../progress';
import { isTimeUpNow } from '../time-limit';
import { CompletionAction, CompletionView } from './completion';
import { FeedbackPanel } from './FeedbackPanel';
import type { LoadedLesson } from './load-lesson';
import { scoreLesson } from './scoring';
import { createSession, showHint } from './session';

// persistProgress=false (lesson preview) plays the lesson without writing any progress or metrics.
export type LessonRunProps = LoadedLesson & { onExit: () => void; persistProgress?: boolean };

export function LessonRun({ lessonRef, pack, onExit, persistProgress = true }: LessonRunProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const uiLanguage: Language = i18n.language === 'vi' ? 'vi' : 'en';
  const content = contentLanguage(pack.island, uiLanguage);
  const assetUrl = useCallback((file: string) => packFileUrl(lessonRef, file), [lessonRef]);
  const { play: playAudio } = useAudio(assetUrl);

  const session = useMemo(
    () =>
      createSession(pack.activities, (index) => {
        const activity = pack.activities[index];
        return activity ? (getTemplate(activity.type)?.emptyAnswer(activity) ?? null) : null;
      }),
    [pack],
  );
  const [state, dispatch] = useReducer(session.reduce, session.initial);
  const activity = pack.activities[state.activityIndex];
  const template = activity ? getTemplate(activity.type) : undefined;
  const score = useMemo(
    () => scoreLesson(state.outcomes, pack.rewards),
    [state.outcomes, pack.rewards],
  );
  const completionSaved = useRef(false);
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

  useEffect(() => {
    if (activity && !template) dispatch({ type: 'skip' });
  }, [activity, template]);

  useEffect(() => {
    if (activity) void playAudio(activity.promptAudio, uiLanguage);
  }, [activity, playAudio, uiLanguage]);

  useEffect(() => {
    if (!persistProgress || !state.finished || completionSaved.current) return;
    completionSaved.current = true;
    countMetric({ name: 'lesson_complete' });
    recordCompletion({
      lessonId: pack.lessonId,
      lessonVersion: lessonRef.version,
      stars: score.stars,
    }).catch(() => undefined);
  }, [persistProgress, state.finished, pack.lessonId, lessonRef.version, score.stars]);

  if (state.finished) {
    return (
      <ScreenFrame
        topBar={<TopBar homeLabel={t('nav.home')} onHome={() => navigate('/map')} />}
        actionBar={<CompletionAction onContinue={onExit} />}
      >
        <CompletionView stars={score.stars} maxStars={pack.rewards.stars} />
      </ScreenFrame>
    );
  }

  if (!activity || !template) return null;

  function goNext() {
    if (!persistProgress || state.activityIndex >= pack.activities.length - 1) {
      dispatch({ type: 'next' });
      return;
    }
    if (timeUpRef.current) navigate('/time-up');
    else dispatch({ type: 'next' });
  }

  function check() {
    if (!activity || !template) return;
    const correct = template.isCorrect(activity, state.answer);
    dispatch({ type: 'check', correct });
    if (!persistProgress) return;
    if (!correct) countMetric({ name: 'activity_retry', bucket: activity.type });
    recordEvent({
      lessonId: pack.lessonId,
      lessonVersion: lessonRef.version,
      activityId: activity.id,
      type: 'answered',
      payload: { correct, attempt: state.attempts + 1 },
    }).catch(() => undefined);
  }

  const nunuLabel =
    state.result === 'correct'
      ? t('lesson.nunuHappy')
      : state.result === 'retry'
        ? t('lesson.nunuThinking')
        : t('lesson.nunuLabel');
  const promptFiles = activity.promptAudio?.[uiLanguage];
  const hasPromptAudio = promptFiles !== undefined && Object.keys(promptFiles).length > 0;

  return (
    <ScreenFrame
      topBar={
        <TopBar
          backLabel={t('nav.back')}
          onBack={() => navigate(-1)}
          homeLabel={t('nav.home')}
          onHome={() => navigate('/map')}
          end={
            <p className="text-xl text-ink-soft">
              {t('lesson.progress', {
                current: state.activityIndex + 1,
                total: pack.activities.length,
              })}
            </p>
          }
        />
      }
      actionBar={
        state.result === 'correct' ? (
          <Button size="lg" icon={<Icon name="next" />} onClick={goNext}>
            {t('lesson.next')}
          </Button>
        ) : (
          <Button
            size="lg"
            icon={<Icon name="check" />}
            disabled={state.result === 'retry' || !template.isComplete(activity, state.answer)}
            onClick={check}
          >
            {t('lesson.check')}
          </Button>
        )
      }
    >
      <div className="flex flex-col items-center gap-4">
        <NunuPicture pose="think" label={nunuLabel} className="h-24 w-auto" />
        <h2 className="text-center font-heading text-[length:var(--text-prompt)]">
          {localize(activity.prompt, uiLanguage)}
        </h2>
        {hasPromptAudio ? (
          <Button
            variant="secondary"
            icon={<Icon name="sound" />}
            onClick={() => void playAudio(activity.promptAudio, uiLanguage)}
          >
            {t('lesson.listen')}
          </Button>
        ) : null}
      </div>
      <template.View
        activity={activity}
        answer={state.answer}
        onAnswerChange={(answer) => dispatch({ type: 'answer', answer })}
        result={state.result}
        contentLanguage={content}
        uiLanguage={uiLanguage}
        assetUrl={assetUrl}
        playAudio={playAudio}
      />
      <FeedbackPanel
        result={state.result}
        feedback={activity.feedback}
        hint={showHint(state) ? activity.hint : undefined}
        language={uiLanguage}
      />
    </ScreenFrame>
  );
}
