import { LANGUAGES } from '@dreamylearn/language';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import type { ArtName } from './art-corner-api';

const MAX_NAME_LENGTH = 40;

type NameFieldsProps = {
  name: ArtName;
  onChange: (name: ArtName) => void;
  onLeave?: () => void;
};

export function NameFields({ name, onChange, onLeave }: NameFieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      {LANGUAGES.map((language) => (
        <label key={language} className="flex min-w-0 flex-1 basis-48 flex-col gap-1">
          {t(`artCorner.name.${language}`)}
          <input
            className={INPUT_CLASSES}
            value={name[language]}
            maxLength={MAX_NAME_LENGTH}
            onChange={(event) => onChange({ ...name, [language]: event.target.value })}
            onBlur={onLeave}
          />
        </label>
      ))}
    </>
  );
}
