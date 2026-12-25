import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { useTranslation } from 'react-i18next';

import type { SceneUse } from '../scenes-api';

export function SceneUses({ uses }: { uses: readonly SceneUse[] }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const places = uses.map(({ name }) => localize(name, language)).join(', ');
  return (
    <p className="text-ink-soft">{places ? t('scenes.usedOn', { places }) : t('scenes.unused')}</p>
  );
}
