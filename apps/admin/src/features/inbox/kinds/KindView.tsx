import type { ComponentType } from 'react';

import type { Proposal } from '../inbox-api';
import type { ProposalKind } from '../inbox-items';
import { CrayonsProposal } from './CrayonsProposal';
import { IdeaProposal } from './IdeaProposal';
import { LevelProposal } from './LevelProposal';
import { PictureProposal } from './PictureProposal';
import { SceneProposal } from './SceneProposal';

const VIEWS: Record<ProposalKind, ComponentType<{ proposal: Proposal }>> = {
  scene: SceneProposal,
  'coloring-picture': PictureProposal,
  crayons: CrayonsProposal,
  level: LevelProposal,
  idea: IdeaProposal,
};

export function KindView({ proposal }: { proposal: Proposal }) {
  const View = VIEWS[proposal.proposal.kind as ProposalKind];
  return View ? <View proposal={proposal} /> : null;
}
