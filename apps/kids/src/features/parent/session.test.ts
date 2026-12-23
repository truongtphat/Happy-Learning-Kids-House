import { beforeEach, describe, expect, it, vi } from 'vitest';

const client = { POST: vi.fn() };

vi.mock('../../shared/api/api-client', () => ({ getApiClient: () => client }));

import { getSessionState, login, logout, resetSessionForTests, restore } from './session';
import { getAccessToken } from './session-token';

function reply(status: number, data?: unknown) {
  return {
    data,
    error: data ? undefined : { errors: [] },
    response: new Response(null, { status }),
  };
}

beforeEach(() => {
  client.POST.mockReset();
  resetSessionForTests();
  localStorage.clear();
});

describe('parent session', () => {
  it('keepsTheTokenInMemoryOnly', async () => {
    client.POST.mockResolvedValueOnce(
      reply(200, { accessToken: 'secret-token', expiresInSeconds: 900 }),
    );

    const result = await login('parent@example.com', 'a-long-password');

    expect(result).toEqual({ ok: true });
    expect(getAccessToken()).toBe('secret-token');
    expect(localStorage.length).toBe(0);
  });

  it('restoreSignsOutOnA401', async () => {
    client.POST.mockResolvedValueOnce(reply(401));
    await restore();
    expect(getAccessToken()).toBeUndefined();
    expect(getSessionState()).toEqual({ status: 'signedOut' });
  });

  it('logoutClearsTheToken', async () => {
    client.POST.mockResolvedValueOnce(
      reply(200, { accessToken: 'secret-token', expiresInSeconds: 900 }),
    );
    await login('parent@example.com', 'a-long-password');
    client.POST.mockResolvedValueOnce(reply(204));

    await logout();

    expect(getAccessToken()).toBeUndefined();
    expect(getSessionState()).toEqual({ status: 'signedOut' });
  });

  it('triesOnceMoreWhenAnotherTabRefreshedFirst', async () => {
    client.POST.mockResolvedValueOnce({
      ...reply(401),
      error: { errors: ['refresh_superseded'] },
    }).mockResolvedValueOnce(reply(200, { accessToken: 'secret-token', expiresInSeconds: 900 }));

    await restore();

    expect(client.POST).toHaveBeenCalledTimes(2);
    expect(getSessionState()).toEqual({ status: 'signedIn' });
  });

  it('sharesOneRefreshBetweenCallsAtTheSameMoment', async () => {
    client.POST.mockResolvedValueOnce(
      reply(200, { accessToken: 'secret-token', expiresInSeconds: 900 }),
    );

    await Promise.all([restore(), restore(), restore()]);

    expect(client.POST).toHaveBeenCalledTimes(1);
    expect(getSessionState()).toEqual({ status: 'signedIn' });
  });
});
