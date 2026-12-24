import { describe, expect, it, vi } from 'vitest';

import { staffCall } from './staff-call';

vi.mock('./session', () => ({ withSession: (call: () => unknown) => call() }));

const refused =
  (status: number, ...errors: string[]) =>
  async () => ({
    error: { errors },
    response: new Response(null, { status }),
  });

describe('staffCall', () => {
  it('gives the data, also when an answer has none', async () => {
    const response = new Response(null, { status: 204 });
    expect(await staffCall(async () => ({ data: 1, response }))).toEqual({ ok: true, data: 1 });
    expect(await staffCall(async () => ({ response }))).toEqual({ ok: true, data: undefined });
  });

  it('prefers the text of the feature, then the shared one', async () => {
    const own = { not_draft: 'lessons.errors.notDraft' };
    expect(await staffCall(refused(400, 'unknown', 'not_draft'), own)).toEqual({
      ok: false,
      errorKey: 'lessons.errors.notDraft',
    });
    expect(await staffCall(refused(413, 'file_too_large'), own)).toEqual({
      ok: false,
      errorKey: 'errors.file_too_large',
    });
    expect(await staffCall(refused(500))).toEqual({ ok: false, errorKey: 'errors.generic' });
  });
});
