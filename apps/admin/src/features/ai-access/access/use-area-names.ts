import { useTranslation } from 'react-i18next';

export function useAreaNames(): (areas: readonly string[]) => string {
  const { t } = useTranslation();
  return (areas) => areas.map((area) => t(`aiAccess.areas.${area}`)).join(', ');
}
