import type { InboxLesson, Proposal, ProposalItem } from './inbox-api';

/** For tests. */
export const ok = <T>(data: T) => ({ ok: true as const, data });

export const PROPOSAL_ITEM: ProposalItem = {
  id: 'p1',
  kind: 'idea',
  title: 'A music island',
  status: 'open',
  madeBy: 'Lan',
  madeWith: 'Claude Code',
  createdAt: '2026-12-21T08:00:00Z',
  updatedAt: '2026-12-21T08:00:00Z',
  decidedAt: null,
  note: null,
};

export const INBOX_LESSON: InboxLesson = {
  lessonId: 'l1',
  version: 2,
  title: { en: 'Counting to ten', vi: 'Đếm đến mười' },
  islandName: { en: 'Math', vi: 'Toán' },
  status: 'in_review',
  madeById: 's1',
  madeBy: 'Minh',
  madeWith: 'Codex',
  sentAt: '2026-12-20T08:00:00Z',
  note: null,
};

export function proposalOf(
  kind: string,
  content: unknown,
  changes: Partial<Proposal> = {},
): Proposal {
  return {
    proposal: { ...PROPOSAL_ITEM, kind },
    content: content as Proposal['content'],
    contentHash: 'hash-1',
    hasNewerState: false,
    pictures: [],
    problems: [],
    madeId: null,
    ...changes,
  };
}
