import { Panel } from '../../../shared/ui/Panel';
import type { Proposal } from '../inbox-api';

type IdeaContent = { title: string; text: string };

/** Only text: what looks like code or a link stays text. */
export function IdeaProposal({ proposal }: { proposal: Proposal }) {
  const { text } = proposal.content as unknown as IdeaContent;
  return (
    <Panel>
      <p className="break-words whitespace-pre-wrap">{text}</p>
    </Panel>
  );
}
