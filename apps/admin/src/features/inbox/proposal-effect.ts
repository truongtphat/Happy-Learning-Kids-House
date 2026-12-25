import type { Proposal } from './inbox-api';

/** What accepting does: the kind, or `level-order`, the only one that children notice at once. */
export type ProposalEffect = string;

export function effectOf({ proposal, content }: Proposal): ProposalEffect {
  const { order } = content as { order?: unknown };
  return proposal.kind === 'level' && order ? 'level-order' : proposal.kind;
}

export function acceptLabelKey(effect: ProposalEffect) {
  if (effect === 'idea') return 'inbox.acceptIdea';
  if (effect === 'level-order') return 'inbox.acceptOrder';
  return 'inbox.accept';
}
