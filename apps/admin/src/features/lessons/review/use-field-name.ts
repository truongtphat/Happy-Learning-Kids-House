import { useTranslation } from 'react-i18next';

import { fieldOf, numberOf } from './content-leaves';

const LANGUAGE_ENDING = /\.(en|vi)(\.\d+)?$/;

/** The place of a value in words, for example "Choice 2 (VI)". An unknown place is shown as it is. */
export function useFieldName(): (path: string) => string {
  const { t } = useTranslation();
  return (path) => {
    const language = LANGUAGE_ENDING.exec(path)?.[1]?.toUpperCase();
    const place = path.replace(LANGUAGE_ENDING, '');
    const name = t(`review.fields.${fieldOf(place)}`, { defaultValue: place });
    const number = name === place ? undefined : numberOf(place);
    return [name, number, language && `(${language})`].filter(Boolean).join(' ');
  };
}
