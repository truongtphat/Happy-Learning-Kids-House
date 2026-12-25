import { useTranslation } from 'react-i18next';

type MadeWithProps = { tool?: string | null; person?: string | null };

/** Whose work it is, and which AI tool helped. */
export function MadeWith({ tool, person }: MadeWithProps) {
  const { t } = useTranslation();
  if (!tool && !person) return null;
  if (!tool) return <>{t('inbox.madeBy', { person })}</>;
  return <>{person ? t('inbox.madeWithBy', { tool, person }) : t('inbox.madeWith', { tool })}</>;
}
