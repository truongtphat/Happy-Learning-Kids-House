import type { ListenAndPickActivity } from '@dreamylearn/lesson-schema';
import { Button, Icon } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { Language } from '../../../shared/i18n/i18n';
import { localize } from '../../../shared/i18n/localize';
import type { ActivityViewProps } from '../../lesson-player/template';
import { ChoiceGrid } from '../shared/ChoiceGrid';

type Playback = { activity: ListenAndPickActivity; language: Language; played: boolean };

export function ListenAndPickView({
  activity,
  answer,
  onAnswerChange,
  result,
  contentLanguage,
  assetUrl,
  playAudio,
}: ActivityViewProps<ListenAndPickActivity, string | null>) {
  const { t } = useTranslation();
  const hasAudio = Object.keys(activity.targetAudio[contentLanguage] ?? {}).length > 0;
  const [playback, setPlayback] = useState<Playback | null>(null);
  // Ignore an outcome that belongs to a previous activity or language.
  const audioPlayed =
    playback && playback.activity === activity && playback.language === contentLanguage
      ? playback.played
      : null;

  useEffect(() => {
    let active = true;
    playAudio(activity.targetAudio, contentLanguage).then((played) => {
      if (active) setPlayback({ activity, language: contentLanguage, played });
    });
    return () => {
      active = false;
    };
  }, [activity, contentLanguage, playAudio]);

  function listenAgain() {
    playAudio(activity.targetAudio, contentLanguage).then((played) =>
      setPlayback({ activity, language: contentLanguage, played }),
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {hasAudio ? (
        <Button variant="secondary" icon={<Icon name="sound" />} onClick={listenAgain}>
          {t('lesson.listen')}
        </Button>
      ) : null}
      {audioPlayed === false ? (
        <p className="font-heading text-2xl">
          {t('activities.caption', { text: localize(activity.targetCaption, contentLanguage) })}
        </p>
      ) : null}
      <ChoiceGrid
        choices={activity.choices}
        selectedId={answer}
        result={result}
        onSelect={onAnswerChange}
        language={contentLanguage}
        assetUrl={assetUrl}
        stateLabels={{ correct: t('lesson.correct'), retry: t('lesson.tryAgain') }}
      />
    </div>
  );
}
