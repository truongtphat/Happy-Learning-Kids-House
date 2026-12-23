import { useTranslation } from 'react-i18next';

import { endsSoon } from '../../access/access-state';
import type { AccessPass } from './access-api';
import { openPassEnd } from './use-child-pass';

/** Until when a child may play, in words. */
export function PassStatus({ pass }: { pass: AccessPass }) {
  const { t, i18n } = useTranslation();
  const endsAt = openPassEnd(pass);
  if (!endsAt) return <p>{t('access.closed')}</p>;

  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long' }).format(
    new Date(endsAt),
  );
  return (
    <>
      <p>{t('access.openUntil', { date })}</p>
      {endsSoon(endsAt, new Date()) ? (
        <p className="rounded-2xl bg-surface-muted p-4">{t('access.endsSoon')}</p>
      ) : null}
      {pass.renewedOnDevice ? <p className="text-ink-soft">{t('access.renewedOnDevice')}</p> : null}
    </>
  );
}
