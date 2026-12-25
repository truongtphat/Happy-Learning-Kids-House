import { useLanguage } from '@dreamylearn/language/i18n';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { Share } from './usage-numbers';

/** Numbers and days as people write them in the language of the Studio. */
export function useUsageFormat() {
  const { t } = useTranslation();
  const language = useLanguage();
  return useMemo(() => {
    const whole = new Intl.NumberFormat(language);
    const short = new Intl.NumberFormat(language, { maximumFractionDigits: 1 });
    const percent = new Intl.NumberFormat(language, { style: 'percent' });
    const day = new Intl.DateTimeFormat(language, {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
    return {
      count: (value: number) => whole.format(value),
      average: (value: number) => short.format(value),
      seconds: (milliseconds: number) =>
        t('aiAccess.usage.seconds', { value: short.format(milliseconds / 1000) }),
      day: (value: string) => day.format(new Date(value)),
      percent: ({ percent: value }: Share) =>
        value === undefined ? undefined : percent.format(value / 100),
      partOf: ({ part, whole: all }: Share) =>
        t('aiAccess.usage.partOf', { part: whole.format(part), whole: whole.format(all) }),
    };
  }, [language, t]);
}
