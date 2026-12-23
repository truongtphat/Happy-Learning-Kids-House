import type { ContentLanguage } from '@dreamylearn/lesson-schema';
import { Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

export type PathSwitchProps = {
  languages: ContentLanguage[];
  current: ContentLanguage;
  onChange: (language: ContentLanguage) => void;
};

/** Chooses what to learn on an island with two paths; each name is written in its own language. */
export function PathSwitch({ languages, current, onChange }: PathSwitchProps) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t('island.paths')} className="flex gap-3 px-2 pb-4">
      {languages.map((language) => {
        const isCurrent = language === current;
        return (
          <button
            key={language}
            type="button"
            lang={language}
            aria-pressed={isCurrent}
            onClick={() => onChange(language)}
            className={`flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl border-3 px-3 font-heading text-xl font-semibold ${
              isCurrent ? 'border-primary bg-primary-soft' : 'border-border bg-card'
            }`}
          >
            {isCurrent ? <Icon name="check" size={22} /> : null}
            {t(`island.path.${language}`)}
          </button>
        );
      })}
    </div>
  );
}
