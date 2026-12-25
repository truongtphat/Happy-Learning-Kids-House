import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import { CardPage } from '../../shared/ui/CardPage';
import { loadRequestInfo } from '../ai-access/ai-access-api';
import { SignInSteps } from './SignInSteps';

export function SignInScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [takesRequests, setTakesRequests] = useState(false);

  useEffect(() => {
    void loadRequestInfo().then((result) => setTakesRequests(result.ok && result.data.isOpen));
  }, []);

  return (
    <CardPage title={t('signIn.title')}>
      <SignInSteps onDone={() => navigate('/', { replace: true })} />
      {takesRequests ? (
        <p className="mt-5 border-t border-border pt-4">
          <Link to="/request-access" className="font-bold text-primary underline">
            {t('aiAccess.request.title')}
          </Link>
        </p>
      ) : null}
    </CardPage>
  );
}
