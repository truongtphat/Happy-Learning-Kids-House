import { beforeEach, describe, expect, it, vi } from 'vitest';

const client = { GET: vi.fn(), POST: vi.fn() };

vi.mock('../../shared/api/api-client', () => ({ getApiClient: () => client }));

import { getSessionState, login, resetSessionForTests, restore, withSession } from './session';
import { getAccessToken } from './session-token';

function reply(status: number, data?: unknown) {
  return {
    data,
    error: data ? undefined : { errors: ['invalid_credentials'] },
    response: new Response(null, { status }),
  };
}

beforeEach(() => {
  client.GET.mockReset();
  client.POST.mockReset();
  resetSessionForTests();
});

describe('staff session', () => {
  it('loginStoresTheTokenInMemoryAndLoadsTheRole', async () => {
    client.POST.mockResolvedValueOnce(reply(200, { accessToken: 'secret', expiresInSeconds: 900 }));
    client.GET.mockResolvedValueOnce(reply(200, { id: 'staff-1', role: 'author' }));

    const result = await login('staff@example.com', 'a-long-password');

    expect(result).toEqual({ ok: true });
    expect(getAccessToken()).toBe('secret');
    expect(getSessionState()).toEqual({ status: 'signedIn', role: 'author' });
  });

  it('keeps the person outside while the second step is missing', async () => {
    client.POST.mockResolvedValueOnce(reply(200, { ticket: 'ticket-1', next: 'code' }));

    const result = await login('staff@example.com', 'a-long-password');

    expect(result).toEqual({ ok: true, next: { step: 'code', ticket: 'ticket-1' } });
    expect(getAccessToken()).toBeUndefined();
    expect(getSessionState().status).toBe('unknown');
  });

  it('failedLoginLeavesTheSessionSignedOut', async () => {
    client.POST.mockResolvedValueOnce(reply(401));

    const result = await login('staff@example.com', 'wrong-password');

    expect(result).toEqual({ ok: false, errorKey: 'errors.invalid_credentials' });
    expect(getAccessToken()).toBeUndefined();
    expect(getSessionState().status).toBe('unknown');
  });

  it('restoreSignsOutOnA401', async () => {
    client.POST.mockResolvedValueOnce(reply(401));

    await restore();

    expect(getAccessToken()).toBeUndefined();
    expect(getSessionState()).toEqual({ status: 'signedOut' });
  });

  it('triesOnceMoreWhenAnotherTabRefreshedFirst', async () => {
    client.POST.mockResolvedValueOnce({
      ...reply(401),
      error: { errors: ['refresh_superseded'] },
    }).mockResolvedValueOnce(reply(200, { accessToken: 'fresh', expiresInSeconds: 900 }));
    client.GET.mockResolvedValueOnce(reply(200, { id: 'staff-1', role: 'admin' }));

    await restore();

    expect(client.POST).toHaveBeenCalledTimes(2);
    expect(getSessionState()).toEqual({ status: 'signedIn', role: 'admin' });
  });

  it('withSessionRetriesOnceAfterA401', async () => {
    client.POST.mockResolvedValueOnce(reply(200, { accessToken: 'fresh', expiresInSeconds: 900 }));
    client.GET.mockResolvedValueOnce(reply(200, { id: 'staff-1', role: 'admin' }));
    const call = vi
      .fn()
      .mockResolvedValueOnce({ response: new Response(null, { status: 401 }) })
      .mockResolvedValueOnce({ response: new Response(null, { status: 200 }) });

    const result = await withSession(call);

    expect(call).toHaveBeenCalledTimes(2);
    expect(result.response.status).toBe(200);
  });

  it('aLostConnectionKeepsASignedInSession', async () => {
    client.POST.mockResolvedValueOnce(reply(200, { accessToken: 'secret', expiresInSeconds: 900 }));
    client.GET.mockResolvedValueOnce(reply(200, { id: 'staff-1', role: 'author' }));
    await login('staff@example.com', 'a-long-password');

    client.POST.mockResolvedValueOnce({ response: Response.error() });
    await restore();

    expect(getSessionState()).toEqual({ status: 'signedIn', role: 'author' });
  });

  it('aLostConnectionOnLoadShowsSignIn', async () => {
    client.POST.mockResolvedValueOnce({ response: Response.error() });
    await restore();
    expect(getSessionState()).toEqual({ status: 'signedOut' });
  });
});
