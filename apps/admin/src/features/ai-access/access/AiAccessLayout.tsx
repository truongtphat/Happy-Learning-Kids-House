import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';

import { useSession } from '../../session/session';
import { AccessSwitch } from './AccessSwitch';

const TABS = [
  { to: '/ai-access', labelKey: 'aiAccess.tabs.connect', end: true, forAll: true },
  { to: '/ai-access/people', labelKey: 'aiAccess.tabs.people', end: false },
  { to: '/ai-access/guests', labelKey: 'aiAccess.tabs.guests', end: false },
  { to: '/ai-access/usage', labelKey: 'aiAccess.tabs.usage', end: false, forAll: true },
  { to: '/ai-access/log', labelKey: 'aiAccess.tabs.log', end: false },
];

export function AiAccessLayout() {
  const { t } = useTranslation();
  const session = useSession();
  const isAdmin = session.status === 'signedIn' && session.role === 'admin';
  // Staff have no access state; people who asked for access wait until they are approved.
  const mayUse =
    session.status === 'signedIn' && (session.accessState ?? 'approved') === 'approved';

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <h1 className="font-heading text-2xl font-semibold">{t('aiAccess.title')}</h1>
      {isAdmin ? <AccessSwitch /> : null}
      {mayUse ? (
        <nav
          aria-label={t('aiAccess.title')}
          className="flex flex-wrap self-start rounded-xl bg-surface-muted p-1"
        >
          {TABS.filter((tab) => isAdmin || tab.forAll).map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className="min-h-11 content-center rounded-lg px-4 font-bold focus-visible:outline-3 focus-visible:outline-primary aria-[current=page]:bg-card aria-[current=page]:shadow-soft"
            >
              {t(tab.labelKey)}
            </NavLink>
          ))}
        </nav>
      ) : null}
      <Outlet />
    </div>
  );
}
