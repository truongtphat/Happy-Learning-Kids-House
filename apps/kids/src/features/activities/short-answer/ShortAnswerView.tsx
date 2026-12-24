import { localize } from '@dreamylearn/language';
import {
  MAX_ANSWER_LENGTH,
  MAX_OWN_WORDS_LENGTH,
  type ShortAnswerActivity,
} from '@dreamylearn/lesson-schema';
import type { KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';

import type { ActivityViewProps } from '../../lesson-player/template';
import { ItemPicture } from '../shared/ItemPicture';
import type { PlaceMark } from '../shared/place-tile';
import { PlaceMarkBadge } from '../shared/PlaceMarkBadge';
import { useKeyboardRoom } from './use-keyboard-room';

const FIELD_COLORS: Record<PlaceMark, string> = {
  none: 'border-primary bg-card',
  correct: 'border-success bg-success-soft',
  retry: 'border-retry bg-retry-soft',
};

/** What the child types stays on this screen: it is never saved, sent or logged. */
export function ShortAnswerView({
  activity: { prompt, image, accepted, sample },
  answer,
  onAnswerChange,
  onSubmit,
  result,
  contentLanguage,
  assetUrl,
}: ActivityViewProps<ShortAnswerActivity, string>) {
  const { t } = useTranslation();
  useKeyboardRoom();
  const isOwnWords = accepted === undefined;
  const shownSample = isOwnWords && result === 'correct' ? sample : undefined;
  const mark = isOwnWords ? 'none' : result;
  const label = t('activities.yourAnswer');

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // While a Vietnamese keyboard still builds a letter, Enter belongs to it.
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onSubmit?.();
  }

  return (
    <div className="flex flex-col items-center gap-[clamp(0.75rem,4cqh,2rem)] sideways-phone:flex-row sideways-phone:gap-4 keyboard-open:flex-row keyboard-open:gap-3">
      {image ? (
        <div className={shownSample ? 'sideways-phone:hidden' : undefined}>
          <ItemPicture
            item={{ label: prompt, image }}
            assetUrl={assetUrl}
            size={shownSample ? 'xs' : 'lg'}
          />
        </div>
      ) : null}
      <div className="flex w-full min-w-0 max-w-[36rem] flex-1 flex-col gap-3 sideways-phone:gap-1.5">
        <div className="relative">
          <input
            type="text"
            lang={contentLanguage}
            aria-label={mark === 'retry' ? `${label}. ${t('lesson.tryAgain')}` : label}
            aria-invalid={mark === 'retry'}
            placeholder={label}
            value={answer}
            maxLength={isOwnWords ? MAX_OWN_WORDS_LENGTH : MAX_ANSWER_LENGTH}
            disabled={result === 'correct'}
            onChange={(event) => onAnswerChange(event.target.value)}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="done"
            className={`min-h-16 w-full rounded-2xl border-3 px-4 font-heading text-2xl text-ink opacity-100 placeholder:text-ink-soft focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary md:text-3xl sideways-phone:min-h-14 keyboard-open:min-h-14 ${FIELD_COLORS[mark]}`}
          />
          <PlaceMarkBadge mark={mark} small />
        </div>
        {shownSample ? (
          <div className="rounded-2xl bg-surface-muted px-4 py-2 md:py-4 sideways-phone:py-0.5">
            <p className="text-xl leading-snug text-ink-soft">{t('activities.oneAnswer')}</p>
            <p
              lang={contentLanguage}
              className="font-heading text-xl leading-snug text-ink md:text-2xl"
            >
              {localize(shownSample, contentLanguage)}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
