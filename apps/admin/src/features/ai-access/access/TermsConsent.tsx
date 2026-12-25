import { useTranslation } from 'react-i18next';

type TermsConsentProps = {
  label: string;
  accepted: boolean;
  onChange: (accepted: boolean) => void;
};

export function TermsConsent({ label, accepted, onChange }: TermsConsentProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2">
      <details className="rounded-xl bg-surface-muted px-4 py-2">
        <summary className="min-h-9 cursor-pointer content-center font-bold">
          {t('aiAccess.terms.title')}
        </summary>
        <ul className="list-disc py-2 pl-5">
          <li>{t('aiAccess.terms.ownWork')}</li>
          <li>{t('aiAccess.terms.noPersonalData')}</li>
          <li>{t('aiAccess.terms.mayUse')}</li>
          <li>{t('aiAccess.terms.isRecorded')}</li>
        </ul>
      </details>
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          className="size-5 shrink-0 accent-primary"
          checked={accepted}
          onChange={(event) => onChange(event.target.checked)}
        />
        {label}
      </label>
    </div>
  );
}
