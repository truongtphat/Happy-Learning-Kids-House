import { useLanguage } from '@dreamylearn/language/i18n';

/** Date and time as people write them in the language of the Studio. */
export function useDateFormat(): (at: string) => string {
  const format = new Intl.DateTimeFormat(useLanguage(), {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return (at) => format.format(new Date(at));
}
