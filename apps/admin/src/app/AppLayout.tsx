import { otherLanguage } from '@dreamylearn/language';
import { changeLanguage, useLanguage } from '@dreamylearn/language/i18n';
import { Icon, ToolIcon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router';

import { logout, useSession } from '../features/session/session';

const AI_ACCESS = '/ai-access';
const INBOX = '/inbox';

const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.home', icon: <Icon name="home" />, end: true },
  { to: INBOX, labelKey: 'nav.inbox', icon: <ToolIcon name="inbox" />, end: false },
  { to: '/lessons', labelKey: 'nav.lessons', icon: <ToolIcon name="book" />, end: false },
  { to: '/media', labelKey: 'nav.media', icon: <ToolIcon name="image" />, end: false },
  { to: '/voices', labelKey: 'nav.voices', icon: <ToolIcon name="voice" />, end: false },
  {
    to: '/art-corner',
    labelKey: 'nav.artCorner',
    icon: <ToolIcon name="pencil" />,
    end: false,
    adminsOnly: true,
  },
  {
    to: '/scenes',
    labelKey: 'nav.scenes',
    icon: <ToolIcon name="scene" />,
    end: false,
    adminsOnly: true,
  },
  { to: AI_ACCESS, labelKey: 'nav.aiAccess', icon: <ToolIcon name="plug" />, end: false },
];

const MENU_ENTRY_CLASSES =
  'flex min-h-11 items-center gap-3 rounded-xl px-3 text-left font-bold hover:bg-ink/6 ' +
  'focus-visible:outline-3 focus-visible:outline-primary';

export function AppLayout() {
  const { t } = useTranslation();
  const session = useSession();
  const isAdmin = session.status === 'signedIn' && session.role === 'admin';
  const isContributor = session.status === 'signedIn' && session.role === 'contributor';
  // Before approval there is nothing to look at, and the server refuses the inbox.
  const forContributors =
    session.status === 'signedIn' && session.accessState === 'approved'
      ? [INBOX, AI_ACCESS]
      : [AI_ACCESS];
  const nextLanguage = otherLanguage(useLanguage());
  const { pathname } = useLocation();
  const items = NAV_ITEMS.filter((item) =>
    isContributor ? forContributors.includes(item.to) : isAdmin || !item.adminsOnly,
  );

  // The server refuses contributors everywhere else, so other pages would only show errors.
  if (isContributor && !forContributors.some((path) => pathname.startsWith(path)))
    return <Navigate to={AI_ACCESS} replace />;

  return (
    <div className="flex min-h-dvh flex-col min-[900px]:flex-row">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-surface-muted p-3 min-[900px]:sticky min-[900px]:top-0 min-[900px]:h-dvh min-[900px]:w-56 min-[900px]:shrink-0 min-[900px]:flex-col min-[900px]:flex-nowrap min-[900px]:items-stretch min-[900px]:overflow-y-auto min-[900px]:py-5">
        <div className="flex items-center gap-3 px-2 min-[900px]:pb-4">
          <img src="/icon-192.png" alt="" className="size-10 rounded-xl" />
          <span className="font-heading text-lg leading-tight font-semibold max-sm:sr-only">
            {t('nav.title')}
          </span>
        </div>
        <nav
          aria-label={t('nav.title')}
          className="flex flex-wrap gap-1 max-[900px]:order-last max-[900px]:w-full min-[900px]:flex-col"
        >
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={`${MENU_ENTRY_CLASSES} aria-[current=page]:bg-card aria-[current=page]:shadow-soft aria-[current=page]:[&>svg]:text-primary`}
            >
              {item.icon}
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 min-[900px]:mt-auto min-[900px]:ml-0 min-[900px]:flex-col min-[900px]:items-stretch min-[900px]:border-t min-[900px]:border-border min-[900px]:pt-3">
          {session.status === 'signedIn' ? (
            <>
              <p className="px-3 text-ink-soft">{t(`roles.${session.role}`)}</p>
              {isContributor ? null : (
                <NavLink to="/sign-in-safety" className={MENU_ENTRY_CLASSES}>
                  <ToolIcon name="lock" />
                  <span className="max-sm:sr-only">{t('nav.signInSafety')}</span>
                </NavLink>
              )}
            </>
          ) : null}
          <button
            type="button"
            lang={nextLanguage}
            className={MENU_ENTRY_CLASSES}
            onClick={() => void changeLanguage(nextLanguage)}
          >
            <ToolIcon name="globe" />
            <span className="max-sm:sr-only">{t('nav.switchLanguage')}</span>
          </button>
          <button type="button" className={MENU_ENTRY_CLASSES} onClick={() => void logout()}>
            <ToolIcon name="logout" />
            <span className="max-sm:sr-only">{t('nav.signOut')}</span>
          </button>
        </div>
      </header>
      <main className="min-w-0 flex-1 p-4 min-[900px]:p-8">
        <Outlet />
      </main>
    </div>
  );
}
