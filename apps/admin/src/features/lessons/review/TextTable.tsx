import { LANGUAGES } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { useTranslation } from 'react-i18next';

import { languageName } from '../../../shared/i18n/language-name';
import type { TextEntry } from './all-texts';
import { useFieldName } from './use-field-name';

/** Both languages side by side, so that a text in only one of them stands out. */
export function TextTable({ caption, entries }: { caption: string; entries: TextEntry[] }) {
  const { t } = useTranslation();
  const fieldName = useFieldName();
  const shownIn = useLanguage();

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-xl table-fixed text-left">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-1/4 py-1 pr-3">
              {t('review.place')}
            </th>
            {LANGUAGES.map((language) => (
              <th key={language} scope="col" className="py-1 pr-3">
                {languageName(language, shownIn)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.map(({ path, texts }) => (
            <tr key={path} className="border-t border-border align-top">
              <th scope="row" className="py-2 pr-3 font-normal break-words text-ink-soft">
                {fieldName(path)}
              </th>
              {typeof texts === 'string' ? (
                <td colSpan={LANGUAGES.length} className="py-2 pr-3 break-words">
                  {texts}
                </td>
              ) : (
                LANGUAGES.map((language) => (
                  <td key={language} lang={language} className="py-2 pr-3 break-words">
                    {texts[language] ?? <strong>{t('review.missing')}</strong>}
                  </td>
                ))
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
