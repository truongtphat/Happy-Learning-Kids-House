import { localize } from '@dreamylearn/language';
import {
  type FillBlankActivity,
  type FillBlankAnswer,
  isBlankRight,
} from '@dreamylearn/lesson-schema';
import { useEffect, useEffectEvent } from 'react';
import { useTranslation } from 'react-i18next';

import type { ActivityViewProps } from '../../lesson-player/template';
import { ItemPicture } from '../shared/ItemPicture';
import { placeMark, TILE_CLASSES } from '../shared/place-tile';
import { PlaceMarkBadge } from '../shared/PlaceMarkBadge';
import { BLANK_TEXT_CLASSES, blankClasses, blankWidth } from './blank-classes';
import { withoutBlank } from './blank-tiles';
import { BlankSentence } from './BlankSentence';
import { keyFromKeyboard, type PadKey, pressKey } from './number-entry';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const;
const KEY_CLASSES = `${TILE_CLASSES} ${BLANK_TEXT_CLASSES} min-h-14 min-w-14 border-b-[5px] border-border bg-card active:bg-primary-soft sideways-phone:border-b-4`;

export function NumberBlankView({
  activity: { input, text, blanks, image },
  answer,
  onAnswerChange,
  result,
  contentLanguage,
  assetUrl,
}: ActivityViewProps<FillBlankActivity, FillBlankAnswer>) {
  const { t } = useTranslation();
  const locked = result === 'correct';
  // The number pad has exactly one blank.
  const blank = blanks[0]!;
  const shown = answer[blank.id] ?? '';
  const mark = shown
    ? placeMark(result, isBlankRight(input, blank, shown, contentLanguage))
    : 'none';

  function press(key: PadKey) {
    const next = pressKey(shown, key);
    if (locked || next === shown) return;
    onAnswerChange(next === '' ? withoutBlank(answer, blank.id) : { ...answer, [blank.id]: next });
  }

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const key = keyFromKeyboard(event);
    if (key && !event.ctrlKey && !event.metaKey && !event.altKey) press(key);
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => handleKeyDown(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center gap-[clamp(0.75rem,4cqh,2rem)] sideways-phone:flex-row sideways-phone:gap-4">
      {image ? <ItemPicture item={{ label: text, image }} assetUrl={assetUrl} size="lg" /> : null}
      <BlankSentence
        text={localize(text, contentLanguage)}
        renderBlank={() => (
          <span
            aria-live="polite"
            data-number-blank
            style={{ minWidth: blankWidth(['000']) }}
            className={blankClasses(shown !== '', mark)}
          >
            {shown || <span className="sr-only">{t('activities.emptyBlank')}</span>}
            {mark === 'retry' ? <span className="sr-only">. {t('lesson.tryAgain')}</span> : null}
            <PlaceMarkBadge mark={mark} small />
          </span>
        )}
      />
      <div className="grid shrink-0 grid-cols-5 gap-2 md:gap-3 sideways-phone:grid-cols-6 sideways-phone:gap-1">
        {DIGITS.map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={locked}
            onClick={() => press(digit)}
            className={`${KEY_CLASSES} md:min-w-18`}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          disabled={locked || shown === ''}
          onClick={() => press('delete')}
          className={`${KEY_CLASSES} col-span-3 col-start-2 disabled:opacity-60 sideways-phone:col-span-2 sideways-phone:col-start-auto`}
        >
          {t('activities.delete')}
        </button>
      </div>
    </div>
  );
}
