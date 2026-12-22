import { useTranslation } from 'react-i18next';

/** Opens the public privacy notice; shows nothing until its address is configured. */
export function PrivacyLink() {
  const { t } = useTranslation();
  const privacyUrl = import.meta.env.VITE_PRIVACY_URL;
  if (!privacyUrl) return null;
  return (
    <a
      href={privacyUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-11 items-center underline"
    >
      {t('settings.privacy')}
    </a>
  );
}
