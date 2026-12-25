import { type Language, localize } from '@dreamylearn/language';

import type { InboxLesson, ProposalItem } from './inbox-api';

export const PROPOSAL_KINDS = ['scene', 'coloring-picture', 'crayons', 'level', 'idea'] as const;
export type ProposalKind = (typeof PROPOSAL_KINDS)[number];
export type InboxKind = 'lesson' | ProposalKind;

export type InboxItem = {
  key: string;
  kind: string;
  title: string;
  to: string;
  /** A key of `inbox.states`. */
  state: string;
  person?: string | null;
  tool?: string | null;
  /** Empty for lessons sent before the time was stored. */
  at?: string | null;
  note?: string | null;
};

const fromLesson =
  (language: Language) =>
  (lesson: InboxLesson): InboxItem => ({
    key: `lesson ${lesson.lessonId} ${lesson.version}`,
    kind: 'lesson',
    title: localize(lesson.title, language),
    to: `/inbox/lessons/${lesson.lessonId}/${lesson.version}`,
    state: lesson.status,
    person: lesson.madeBy,
    tool: lesson.madeWith,
    at: lesson.sentAt,
    note: lesson.note,
  });

const fromProposal = (proposal: ProposalItem): InboxItem => ({
  key: `proposal ${proposal.id}`,
  kind: proposal.kind,
  title: proposal.title,
  to: `/inbox/${proposal.id}`,
  state: proposal.status,
  person: proposal.madeBy,
  tool: proposal.madeWith,
  at: proposal.createdAt,
  note: proposal.note,
});

/** Whoever waits longest comes first; without a time it is the oldest. */
export function toInboxItems(
  lessons: InboxLesson[],
  proposals: ProposalItem[],
  language: Language,
): InboxItem[] {
  const items = [...lessons.map(fromLesson(language)), ...proposals.map(fromProposal)];
  return items.sort((one, other) => timeOf(one) - timeOf(other));
}

const timeOf = ({ at }: InboxItem) => (at ? Date.parse(at) : 0);

export type InboxFilter = { kind: string; person: string };
export const EVERYTHING: InboxFilter = { kind: '', person: '' };

export function filterItems(items: InboxItem[], { kind, person }: InboxFilter): InboxItem[] {
  return items.filter(
    (item) => (kind === '' || item.kind === kind) && (person === '' || item.person === person),
  );
}

export const kindsIn = (items: InboxItem[]) => [...new Set(items.map(({ kind }) => kind))];

export const peopleIn = (items: InboxItem[]) =>
  [...new Set(items.flatMap(({ person }) => (person ? [person] : [])))].sort((one, other) =>
    one.localeCompare(other),
  );
