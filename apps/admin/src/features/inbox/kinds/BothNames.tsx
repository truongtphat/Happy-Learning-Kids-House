import { LANGUAGES, type LocalizedText } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';

import { languageName } from '../../../shared/i18n/language-name';

/** A name in both languages, whatever the language of the Studio. */
export function BothNames({ name }: { name: LocalizedText }) {
  const shownIn = useLanguage();
  return (
    <dl className="flex flex-wrap gap-x-6">
      {LANGUAGES.map((language) => (
        <div key={language} className="flex min-w-0 gap-2">
          <dt className="text-ink-soft">{languageName(language, shownIn)}</dt>
          <dd lang={language} className="font-bold break-words">
            {name[language]}
          </dd>
        </div>
      ))}
    </dl>
  );
}
