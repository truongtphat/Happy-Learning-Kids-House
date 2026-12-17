import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';

import { logout, useSession } from '../features/session/session';
import { changeLanguage } from '../shared/i18n/i18n';

const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.dashboard', roles: ['admin', 'author', 'reviewer'], end: true },
  { to: '/lessons', labelKey: 'nav.lessons', roles: ['admin', 'author', 'reviewer'], end: false },
  { to: '/voices', labelKey: 'nav.voices', roles: ['admin', 'author', 'reviewer'], end: false },
  { to: '/media', labelKey: 'nav.media', roles: ['admin', 'author', 'reviewer'], end: false },
];

export function AppLayout() {
  const { t, i18n } = useTranslation();
  const session = useSession();
  const role = session.status === 'signedIn' ? session.role : undefined;
  const visibleItems = NAV_ITEMS.filter((item) => role !== undefined && item.roles.includes(role));

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-4">
        <div className="flex items-center gap-4">
          <span className="font-heading text-2xl">{t('nav.title')}</span>
          {role ? <span className="text-ink-soft">{t(`roles.${role}`)}</span> : null}
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={() => changeLanguage(i18n.language === 'en' ? 'vi' : 'en')}
          >
            {t('nav.switchLanguage')}
          </Button>
          <Button variant="secondary" onClick={() => void logout()}>
            {t('nav.signOut')}
          </Button>
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-6 md:flex-row">
        <nav aria-label={t('nav.title')} className="flex gap-2 p-4 md:w-56 md:flex-col">
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="rounded-md px-3 py-2 text-base"
            >
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>
        <main className="flex-1 p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
