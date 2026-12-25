import { Button } from '@dreamylearn/ui';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { useLoadable } from '../../../shared/api/use-loadable';
import { CardPage } from '../../../shared/ui/CardPage';
import { LinkButton } from '../../../shared/ui/LinkButton';
import { Notice } from '../../../shared/ui/Notice';
import { logout, restore, useSession } from '../../session/session';
import { SignInSteps } from '../../session/SignInSteps';
import {
  answerConnectRequest,
  type ConnectRequest,
  loadConnectRequest,
  loadMe,
  REQUEST_ENDED,
} from '../ai-access-api';
import { leaveStudio } from './leave-studio';
import { useAreaNames } from './use-area-names';

const NOT_ALLOWED = 'not_allowed';

/** An AI tool opened this page. The request stays in the address while the person signs in. */
export function ConnectScreen() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const session = useSession();
  const requestId = params.get('request');
  const problem = params.get('problem');

  useEffect(() => {
    if (session.status === 'unknown') void restore();
  }, [session.status]);

  let content: ReactNode;
  if (problem === NOT_ALLOWED) {
    content = <Notice tone="error">{t('aiAccess.connect.unknownTool')}</Notice>;
  } else if (problem || !requestId) {
    content = <Notice tone="error">{t(REQUEST_ENDED)}</Notice>;
  } else if (session.status === 'unknown') {
    content = <p role="status">{t('nav.loading')}</p>;
  } else if (session.status === 'signedOut') {
    content = (
      <>
        <p className="mb-4">{t('aiAccess.connect.signInFirst')}</p>
        <SignInSteps onDone={() => undefined} />
      </>
    );
  } else {
    content = <Question requestId={requestId} />;
  }

  return <CardPage title={t('aiAccess.connect.title')}>{content}</CardPage>;
}

function Question({ requestId }: { requestId: string }) {
  const { t } = useTranslation();
  const load = useCallback(async () => {
    const [request, me] = await Promise.all([loadConnectRequest(requestId), loadMe()]);
    if (!request.ok) return request;
    return me.ok
      ? { ok: true as const, data: { request: request.data, email: me.data.email } }
      : me;
  }, [requestId]);
  const [state] = useLoadable(load);

  if (state.status === 'loading') return <p role="status">{t('nav.loading')}</p>;
  if (state.status === 'failed') return <Notice tone="error">{t(state.errorKey)}</Notice>;
  return <Decision requestId={requestId} {...state.data} />;
}

type DecisionProps = { requestId: string; request: ConnectRequest; email: string | null };

function Decision({ requestId, request, email }: DecisionProps) {
  const { t } = useTranslation();
  const areaNames = useAreaNames();
  const [errorKey, setErrorKey] = useState<string>();
  const [answering, setAnswering] = useState(false);
  const hasAccess = request.areas.length > 0;

  async function answer(allow: boolean) {
    setAnswering(true);
    setErrorKey(undefined);
    const result = await answerConnectRequest(requestId, allow);
    if (result.ok) return leaveStudio(result.data.address);
    setAnswering(false);
    setErrorKey(result.errorKey);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-lg font-bold">{t('aiAccess.connect.wants', { tool: request.tool })}</p>
      <p className="flex flex-wrap items-center gap-x-3">
        <span className="break-all">{t('aiAccess.connect.account', { email })}</span>
        <button
          type="button"
          className="min-h-11 font-bold text-primary underline focus-visible:outline-3 focus-visible:outline-primary"
          onClick={() => void logout()}
        >
          {t('aiAccess.connect.notYou')}
        </button>
      </p>
      {hasAccess ? (
        <p>{t('aiAccess.connect.may', { areas: areaNames(request.areas) })}</p>
      ) : (
        <Notice tone="warning">{t('aiAccess.connect.noAccess')}</Notice>
      )}
      <Notice tone="warning">
        <p className="font-bold">{t('aiAccess.connect.onlyIfYou')}</p>
        <p className="break-words">
          {t(request.isLocal ? 'aiAccess.connect.goesToComputer' : 'aiAccess.connect.goesTo', {
            address: request.returnsTo,
          })}
        </p>
      </Notice>
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
      <div className="grid grid-cols-2 gap-3">
        <Button
          size="compact"
          variant="secondary"
          disabled={answering}
          onClick={() => void answer(false)}
        >
          {t('aiAccess.connect.refuse')}
        </Button>
        {hasAccess ? (
          <Button
            size="compact"
            variant="secondary"
            disabled={answering}
            onClick={() => void answer(true)}
          >
            {t('aiAccess.connect.allow')}
          </Button>
        ) : (
          <LinkButton to="/ai-access">{t('aiAccess.title')}</LinkButton>
        )}
      </div>
    </div>
  );
}
