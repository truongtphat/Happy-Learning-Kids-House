import type { components } from '@dreamylearn/api-client';

import { getApiClient } from '../../shared/api/api-client';
import { staffCall, type StaffResult } from '../session/staff-call';

type Schemas = components['schemas'];
export type ProposalItem = Schemas['ProposalListItem'];
export type Proposal = Schemas['ProposalResponse'];
export type InboxLesson = Schemas['LessonInboxItem'];
type Result<T> = Promise<StaffResult<T>>;

export const CHANGED_SINCE = 'inbox.errors.changedSince';
export const NEWER_STATE = 'inbox.errors.newerState';

const ERROR_KEYS: Record<string, string> = {
  not_found: 'inbox.errors.notFound',
  invalid_note: 'inbox.errors.invalidNote',
  proposal_not_open: 'inbox.errors.notOpen',
  proposal_not_ready: 'inbox.errors.notReady',
  changed_since: CHANGED_SINCE,
  newer_state: NEWER_STATE,
};

const at = (id: string) => ({ params: { path: { id } } });

export const listProposals = (status?: 'open'): Result<ProposalItem[]> =>
  staffCall(
    () => getApiClient().GET('/staff/proposals', { params: { query: { Status: status } } }),
    ERROR_KEYS,
  );

export const listInboxLessons = (): Result<InboxLesson[]> =>
  staffCall(() => getApiClient().GET('/staff/inbox/lessons'), ERROR_KEYS);

export const getProposal = (id: string): Result<Proposal> =>
  staffCall(() => getApiClient().GET('/staff/proposals/{id}', at(id)), ERROR_KEYS);

/** The hash names what was on the screen, so nothing else can be accepted. */
export const acceptProposal = (
  id: string,
  contentHash: string,
  evenIfNewer: boolean,
): Result<Proposal> =>
  staffCall(
    () =>
      getApiClient().POST('/staff/proposals/{id}/accept', {
        ...at(id),
        body: { contentHash, evenIfNewer, note: null },
      }),
    ERROR_KEYS,
  );

export const declineProposal = (id: string, note: string): Result<Proposal> =>
  staffCall(
    () => getApiClient().POST('/staff/proposals/{id}/decline', { ...at(id), body: { note } }),
    ERROR_KEYS,
  );
