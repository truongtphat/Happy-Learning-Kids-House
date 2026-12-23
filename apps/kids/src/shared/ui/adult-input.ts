/** Text fields for grown-ups; the border is dark enough to be seen on the card (WCAG 1.4.11). */
const FIELD =
  'w-full rounded-[14px] border-2 border-ink-soft bg-card px-4 ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary ';

export const ADULT_INPUT = FIELD + 'min-h-12 text-lg';
/** For the one short code or PIN a screen is about. */
export const ADULT_CODE_INPUT = FIELD + 'min-h-14 text-2xl';
