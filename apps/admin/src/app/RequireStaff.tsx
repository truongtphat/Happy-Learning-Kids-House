import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';

import { restore, useSession } from '../features/session/session';

// The server enforces every staff endpoint; this only decides what the browser shows.
export function RequireStaff({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const session = useSession();

  useEffect(() => {
    if (session.status === 'unknown') void restore();
  }, [session.status]);

  if (session.status === 'unknown') return <p role="status">{t('nav.loading')}</p>;
  if (session.status === 'signedOut') return <Navigate to="/sign-in" replace />;
  return children;
}
