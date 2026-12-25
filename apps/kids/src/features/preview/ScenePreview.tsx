import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import type { Activity } from '@dreamylearn/lesson-schema';
import { BottomBar, Button, Icon } from '@dreamylearn/ui';
import { useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { drawnPose } from '../../shared/ui/nunu';
import { useViews } from '../activities/use-views';
import { getLoadedView } from '../activities/views';
import { LessonFrame } from '../lesson-player/LessonFrame';
import { LessonTopBar } from '../lesson-player/LessonTopBar';
import { poseFor } from '../lesson-player/nunu-acting';
import { QuestionTitle } from '../lesson-player/QuestionTitle';
import type { CheckResult } from '../lesson-player/template';
import { useCelebration } from '../scene';
import { SAMPLE_ANSWERS, SAMPLE_QUESTION } from './sample-lesson';
import { type SceneMoment, type ScenePreviewState, useKeptPictureUrls } from './use-preview-scene';
import { useReportLayout } from './use-report-layout';

const QUESTIONS: Activity[] = [SAMPLE_QUESTION];
const RESULTS: Record<SceneMoment, CheckResult> = {
  thinking: 'none',
  right: 'correct',
  wrong: 'retry',
};
const nothing = () => undefined;
const noSound = async () => false;

type ScenePreviewProps = { preview: ScenePreviewState };

/** A scene from the Studio's editor behind a sample question. Nothing can be tapped, stored or counted. */
export function ScenePreview({ preview }: ScenePreviewProps) {
  return useViews(QUESTIONS) === 'ready' ? <SampleQuestion preview={preview} /> : null;
}

function SampleQuestion({ preview }: ScenePreviewProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const frame = useRef<HTMLDivElement>(null);
  const { scene, moment, momentAt, receivedAt } = preview;
  const urls = useKeptPictureUrls(preview.pictures);
  const pictureUrl = useCallback((file: string) => urls[file], [urls]);
  const lessonScene = useMemo(() => ({ scene, pictureUrl }), [scene, pictureUrl]);
  const result = RESULTS[moment];
  const isRight = moment === 'right';
  const celebrating = useCelebration(isRight, `moment-${momentAt}`);
  useReportLayout(frame);

  const pose = poseFor({
    activityType: SAMPLE_QUESTION.type,
    result,
    hintShown: false,
    rightCount: 0,
    wrongCount: 1,
  });
  const loadedView = getLoadedView(SAMPLE_QUESTION.type);
  if (!loadedView) return null;

  return (
    <div ref={frame} inert className="contents">
      <LessonFrame
        topBar={<LessonTopBar total={5} current={2} done={isRight ? 2 : 1} onPicture />}
        nunu={{ pose: drawnPose(pose), label: t('lesson.nunuLabel'), happy: isRight }}
        // A new name for every message: the layout is arranged again, because a friend may have moved.
        activityId={`${SAMPLE_QUESTION.id}-${receivedAt}`}
        lessonScene={lessonScene}
        celebrating={celebrating}
        question={{
          text: (
            <QuestionTitle language={language}>
              {localize(SAMPLE_QUESTION.prompt, language)}
            </QuestionTitle>
          ),
        }}
        bottomBar={
          result === 'none' ? (
            <BottomBar
              action={
                <Button size="lg" icon={<Icon name="check" />} className="max-md:flex-1" disabled>
                  {t('lesson.check')}
                </Button>
              }
            />
          ) : (
            <BottomBar
              tone={result}
              message={localize(SAMPLE_QUESTION.feedback[result], language)}
              action={
                isRight ? (
                  <Button size="lg" icon={<Icon name="next" />}>
                    {t('lesson.next')}
                  </Button>
                ) : undefined
              }
            />
          )
        }
      >
        <loadedView.View
          activity={SAMPLE_QUESTION}
          answer={SAMPLE_ANSWERS[moment]}
          onAnswerChange={nothing}
          result={result}
          contentLanguage={language}
          uiLanguage={language}
          assetUrl={String}
          playAudio={noSound}
        />
      </LessonFrame>
    </div>
  );
}
