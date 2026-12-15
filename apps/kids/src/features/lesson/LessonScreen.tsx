import type { ChoiceTileState } from '@dreamylearn/ui';
import { Button, ChoiceTile, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { FIXTURE_LESSON } from '../../shared/fixtures/islands';
import { ArtPlaceholder } from '../../shared/ui/ArtPlaceholder';

type CheckResult = 'none' | 'correct' | 'retry';

export function LessonScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult>('none');

  function selectChoice(choice: string) {
    setSelected(choice);
    setResult('none');
  }

  function tileState(choice: string): ChoiceTileState {
    if (selected !== choice) return 'idle';
    if (result === 'correct') return 'correct';
    if (result === 'retry') return 'retry';
    return 'selected';
  }

  const feedback =
    result === 'correct'
      ? { text: t('lesson.correctMessage'), className: 'bg-success-soft' }
      : result === 'retry'
        ? { text: t('lesson.retryMessage'), className: 'bg-retry-soft' }
        : null;

  return (
    <ScreenFrame
      topBar={
        <TopBar
          backLabel={t('nav.back')}
          onBack={() => navigate(-1)}
          homeLabel={t('nav.home')}
          onHome={() => navigate('/map')}
        />
      }
      actionBar={
        result === 'correct' ? (
          <Button size="lg" icon="→" onClick={() => navigate(-1)}>
            {t('lesson.next')}
          </Button>
        ) : (
          <Button
            size="lg"
            icon="✓"
            disabled={selected === null}
            onClick={() =>
              setResult(selected === FIXTURE_LESSON.correctChoice ? 'correct' : 'retry')
            }
          >
            {t('lesson.check')}
          </Button>
        )
      }
    >
      <div className="flex flex-col items-center gap-4">
        <ArtPlaceholder label={t('lesson.nunuLabel')} className="h-24 w-24" />
        <p className="font-heading text-[length:var(--text-prompt)]">
          {t(FIXTURE_LESSON.promptKey)}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {FIXTURE_LESSON.choices.map((choice) => {
          const state = tileState(choice);
          return (
            <ChoiceTile
              key={choice}
              label={choice}
              state={state}
              stateLabel={state === 'correct' ? t('lesson.correct') : t('lesson.tryAgain')}
              onSelect={() => selectChoice(choice)}
            />
          );
        })}
      </div>
      {feedback ? (
        <p
          role="status"
          className={`rounded-[var(--radius-card)] p-4 text-center text-xl text-ink ${feedback.className}`}
        >
          {feedback.text}
        </p>
      ) : null}
    </ScreenFrame>
  );
}
