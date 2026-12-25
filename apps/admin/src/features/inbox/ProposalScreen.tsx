import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';

import { useLoadable } from '../../shared/api/use-loadable';
import { useDateFormat } from '../../shared/i18n/use-date-format';
import { Notice } from '../../shared/ui/Notice';
import { PictureOrigins } from '../media/PictureOrigins';
import { useSession } from '../session/session';
import type { StaffResult } from '../session/staff-call';
import { DecisionBar } from './DecisionBar';
import {
  acceptProposal,
  CHANGED_SINCE,
  declineProposal,
  getProposal,
  NEWER_STATE,
  type Proposal,
} from './inbox-api';
import { KindView } from './kinds/KindView';
import { MadeWith } from './MadeWith';
import { effectOf } from './proposal-effect';
import { ProposalProblems } from './ProposalProblems';

/** Where an accepted proposal continues. */
const EDITORS: Record<string, (madeId: string | null) => string> = {
  scene: (madeId) => (madeId ? `/scenes/${madeId}` : '/scenes'),
  'coloring-picture': () => '/art-corner',
  crayons: () => '/art-corner',
  level: () => '/lessons',
};

export function ProposalScreen() {
  const { proposalId = '' } = useParams();
  const { t } = useTranslation();
  const [state, reload] = useLoadable(useCallback(() => getProposal(proposalId), [proposalId]));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <Link to="/inbox" className="inline-flex min-h-11 items-center self-start underline">
        {t('inbox.back')}
      </Link>
      {state.status === 'loading' ? <p role="status">{t('nav.loading')}</p> : null}
      {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
      {state.status === 'ready' ? <OpenedProposal opened={state.data} onReload={reload} /> : null}
    </div>
  );
}

type OpenedProposalProps = { opened: Proposal; onReload: () => void };

function OpenedProposal({ opened, onReload }: OpenedProposalProps) {
  const { t } = useTranslation();
  const session = useSession();
  const navigate = useNavigate();
  const formatDate = useDateFormat();
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<string>();
  const { proposal, hasNewerState, problems, madeId } = opened;
  const isAdmin = session.status === 'signedIn' && session.role === 'admin';
  const isOpen = proposal.status === 'open';
  const editor = EDITORS[proposal.kind]?.(madeId ?? null);

  async function decide(
    call: () => Promise<StaffResult<Proposal>>,
    after: (now: Proposal) => string,
  ) {
    setBusy(true);
    setErrorKey(undefined);
    const result = await call();
    setBusy(false);
    if (result.ok) return void navigate(after(result.data));
    setErrorKey(result.errorKey);
    // Something else is there now, so it has to be looked at again.
    if (result.errorKey === CHANGED_SINCE || result.errorKey === NEWER_STATE) onReload();
  }

  return (
    <>
      <header>
        <h1 className="font-heading text-2xl font-semibold break-words">{proposal.title}</h1>
        <p className="text-ink-soft">
          {t(`inbox.kinds.${proposal.kind}`)} · {t(`inbox.states.${proposal.status}`)} ·{' '}
          {formatDate(proposal.updatedAt)}
        </p>
        <p className="break-words text-ink-soft">
          <MadeWith tool={proposal.madeWith} person={proposal.madeBy} />
        </p>
      </header>
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
      {proposal.note ? (
        <Notice tone="warning">{t('inbox.reason', { note: proposal.note })}</Notice>
      ) : null}
      {hasNewerState ? <Notice tone="warning">{t('inbox.newer')}</Notice> : null}
      <ProposalProblems problems={problems} />
      <KindView proposal={opened} />
      <PictureOrigins pictures={opened.pictures} />
      {isAdmin && isOpen ? (
        <DecisionBar
          effect={effectOf(opened)}
          busy={busy}
          canAccept={problems.length === 0}
          hasNewerState={hasNewerState}
          onAccept={() =>
            void decide(
              () => acceptProposal(proposal.id, opened.contentHash, hasNewerState),
              (now) => EDITORS[now.proposal.kind]?.(now.madeId ?? null) ?? '/inbox',
            )
          }
          onDecline={(note) =>
            void decide(
              () => declineProposal(proposal.id, note),
              () => '/inbox',
            )
          }
        />
      ) : null}
      {isAdmin && proposal.status === 'accepted' && editor ? (
        <Link to={editor} className="inline-flex min-h-11 items-center self-start underline">
          {t('inbox.openMade')}
        </Link>
      ) : null}
    </>
  );
}
