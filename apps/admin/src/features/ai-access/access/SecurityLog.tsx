import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoadable } from '../../../shared/api/use-loadable';
import { useDateFormat } from '../../../shared/i18n/use-date-format';
import { Notice } from '../../../shared/ui/Notice';
import { Panel } from '../../../shared/ui/Panel';
import { loadGuests, loadPeople, loadSecurityLog } from '../ai-access-api';

export function SecurityLog() {
  const { t } = useTranslation();
  const formatDate = useDateFormat();
  const load = useCallback(async () => {
    const [log, people, guests] = await Promise.all([
      loadSecurityLog(),
      loadPeople(),
      loadGuests(),
    ]);
    if (!log.ok) return log;
    if (!people.ok) return people;
    if (!guests.ok) return guests;
    const names = new Map([
      ...people.data.map((person) => [person.id, person.name ?? person.email] as const),
      ...guests.data.map((guest) => [guest.id, guest.name] as const),
    ]);
    return { ok: true as const, data: { log: log.data, names } };
  }, []);
  const [state] = useLoadable(load);

  if (state.status === 'loading') return <p role="status">{t('nav.loading')}</p>;
  if (state.status === 'failed') return <Notice tone="error">{t(state.errorKey)}</Notice>;
  const { log, names } = state.data;
  // The log outlives accounts, so some names are gone.
  const nameOf = (id: string | null) =>
    id ? (names.get(id) ?? t('aiAccess.log.deletedAccount')) : null;

  return (
    <Panel title={t('aiAccess.tabs.log')}>
      <p className="mb-2">{t('aiAccess.log.explain')}</p>
      <ul>
        {log.map((event) => {
          const by = event.byId && event.byId !== event.staffId ? nameOf(event.byId) : null;
          return (
            <li
              key={`${event.at} ${event.kind} ${event.staffId}`}
              className="flex flex-wrap gap-x-4 border-t border-border py-2"
            >
              <time dateTime={event.at} className="w-48 shrink-0 text-ink-soft">
                {formatDate(event.at)}
              </time>
              <span className="min-w-0 flex-1 basis-64 break-words">
                <span className="font-bold">
                  {t(`aiAccess.log.kinds.${event.kind}`, { defaultValue: event.kind })}
                </span>
                {[nameOf(event.staffId), by ? t('aiAccess.log.by', { name: by }) : null]
                  .filter(Boolean)
                  .map((part) => ` · ${part}`)}
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
