import { describe, expect, it } from 'vitest';

import { callApi } from './call-api';

describe('callApi', () => {
  it('returnsDataOnOk', async () => {
    const result = await callApi(async () => ({
      data: { a: 1 },
      response: new Response(null, { status: 200 }),
    }));
    expect(result).toEqual({ ok: true, data: { a: 1 } });
  });

  it('mapsProblemCodesToKeys', async () => {
    const result = await callApi(async () => ({
      error: { errors: ['invalid_nickname'] },
      response: new Response(null, { status: 400 }),
    }));
    expect(result).toEqual({
      ok: false,
      status: 400,
      errorKey: 'children.errors.invalid_nickname',
    });
  });

  it('mapsThrownCallsToNetworkKey', async () => {
    const result = await callApi(async () => {
      throw new TypeError('fetch failed');
    });
    expect(result).toEqual({ ok: false, status: 0, errorKey: 'account.errors.network' });
  });
});
