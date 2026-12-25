import type { components } from '@dreamylearn/api-client';

import { getApiClient } from '../../shared/api/api-client';
import { staffCall, type StaffResult } from '../session/staff-call';

type Schemas = components['schemas'];
export type RequestInfo = Schemas['AccessRequestInfo'];
export type AccessRequest = Schemas['AccessRequest'];
export type Me = Schemas['StaffMeResponse'];
export type Person = Schemas['PersonResponse'];
export type Guest = Schemas['GuestResponse'];
export type NewGuest = Schemas['NewGuestResponse'];
export type AiSettings = Schemas['AiSettingsResponse'];
export type SecurityEvent = Schemas['SecurityEventResponse'];
export type ConnectRequest = Schemas['ConnectRequestResponse'];
export type AiConnection = Schemas['AiConnectionResponse'];

export type Usage = Schemas['UsageResponse'];

export const REQUEST_ENDED = 'aiAccess.connect.ended';

const ERROR_KEYS = {
  requests_closed: 'aiAccess.request.closed',
  too_many_waiting: 'aiAccess.errors.tooManyWaiting',
  invalid_name: 'aiAccess.errors.name',
  invalid_email: 'aiAccess.errors.email',
  weak_password: 'aiAccess.errors.password',
  invalid_reason: 'aiAccess.errors.text',
  invalid_note: 'aiAccess.errors.text',
  invalid_areas: 'aiAccess.errors.areas',
  terms_required: 'aiAccess.errors.terms',
  wrong_check_word: 'aiAccess.errors.checkWord',
  not_waiting: 'aiAccess.errors.changed',
  not_approved: 'aiAccess.errors.changed',
  not_found: 'aiAccess.errors.changed',
  link_not_valid: 'aiAccess.newPassword.linkEnded',
  request_ended: REQUEST_ENDED,
  no_ai_access: 'aiAccess.connect.noAccess',
};

const call: typeof staffCall = (send) => staffCall(send, ERROR_KEYS);
const client = getApiClient;
const byId = (id: string) => ({ params: { path: { id } } });

export const loadRequestInfo = (): Promise<StaffResult<RequestInfo>> =>
  call(() => client().GET('/ai-access/requests'));

export const requestAccess = (body: AccessRequest): Promise<StaffResult<unknown>> =>
  call(() => client().POST('/ai-access/requests', { body }));

export const setNewPassword = (code: string, password: string): Promise<StaffResult<unknown>> =>
  call(() => client().POST('/staff/password-reset', { body: { code, password } }));

export const loadMe = (): Promise<StaffResult<Me>> => call(() => client().GET('/staff/me'));

export const loadPeople = (): Promise<StaffResult<Person[]>> =>
  call(() => client().GET('/staff/ai-access/people'));

export const approvePerson = (
  id: string,
  checkWord: string,
  areas: string[],
): Promise<StaffResult<Person>> =>
  call(() =>
    client().POST('/staff/ai-access/people/{id}/approve', {
      ...byId(id),
      body: { checkWord, areas },
    }),
  );

export const declinePerson = (id: string, note: string): Promise<StaffResult<Person>> =>
  call(() =>
    client().POST('/staff/ai-access/people/{id}/decline', { ...byId(id), body: { note } }),
  );

export const setPaused = (id: string, paused: boolean): Promise<StaffResult<Person>> =>
  call(() =>
    client().PATCH('/staff/ai-access/people/{id}', { ...byId(id), body: { paused, areas: null } }),
  );

export const setAreas = (id: string, areas: string[]): Promise<StaffResult<Person>> =>
  call(() =>
    client().PATCH('/staff/ai-access/people/{id}', { ...byId(id), body: { areas, paused: null } }),
  );

export const createPasswordLink = (
  id: string,
): Promise<StaffResult<Schemas['PasswordLinkResponse']>> =>
  call(() => client().POST('/staff/ai-access/people/{id}/password-link', byId(id)));

export const loadGuests = (): Promise<StaffResult<Guest[]>> =>
  call(() => client().GET('/staff/ai-access/guests'));

export const addGuest = (body: Schemas['NewGuestRequest']): Promise<StaffResult<NewGuest>> =>
  call(() => client().POST('/staff/ai-access/guests', { body }));

export const endGuest = (id: string): Promise<StaffResult<unknown>> =>
  call(() => client().DELETE('/staff/ai-access/guests/{id}', byId(id)));

export const loadSettings = (): Promise<StaffResult<AiSettings>> =>
  call(() => client().GET('/staff/ai-access/settings'));

export const saveSettings = (body: AiSettings): Promise<StaffResult<AiSettings>> =>
  call(() => client().PUT('/staff/ai-access/settings', { body }));

export const loadSecurityLog = (): Promise<StaffResult<SecurityEvent[]>> =>
  call(() => client().GET('/staff/ai-access/log'));

/** Days in UTC, both included. */
export const loadUsage = (from: string, to: string): Promise<StaffResult<Usage>> =>
  call(() => client().GET('/staff/ai-usage', { params: { query: { From: from, To: to } } }));

export const loadConnectRequest = (id: string): Promise<StaffResult<ConnectRequest>> =>
  call(() => client().GET('/staff/ai-connect/{id}', byId(id)));

export const answerConnectRequest = (
  id: string,
  allow: boolean,
): Promise<StaffResult<Schemas['ConnectAnswerResponse']>> =>
  call(() => client().POST('/staff/ai-connect/{id}', { ...byId(id), body: { allow } }));

export const loadConnections = (): Promise<StaffResult<AiConnection[]>> =>
  call(() => client().GET('/staff/ai-connections'));

export const endConnection = (id: string): Promise<StaffResult<unknown>> =>
  call(() => client().DELETE('/staff/ai-connections/{id}', byId(id)));
