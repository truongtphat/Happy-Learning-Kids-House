import { beforeEach, describe, expect, it, vi } from 'vitest';

const TAP = [{ type: 'tap-choice' }];

// The views stay loaded for the whole visit, so every test starts with a new copy of the module.
async function freshViews() {
  vi.resetModules();
  return import('./views');
}

describe('loadViews', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('loads what the questions need, once', async () => {
    const { getLoadedView, hasViews, loadViews } = await freshViews();
    expect(hasViews(TAP)).toBe(false);
    await loadViews([...TAP, ...TAP]);
    expect(hasViews(TAP)).toBe(true);
    expect(getLoadedView('tap-choice')?.View).toBeTypeOf('function');
    expect(getLoadedView('sequence')).toBeUndefined();
  });

  it('does not wait for a type nobody knows', async () => {
    const { hasViews, loadViews } = await freshViews();
    await expect(loadViews([{ type: 'dance' }])).resolves.toBeUndefined();
    expect(hasViews([{ type: 'dance' }])).toBe(true);
  });

  it('says when a view is gone, and can try again', async () => {
    const { hasViews, loadViews, ViewNotLoadedError } = await freshViews();
    const { getTemplate } = await import('./registry');
    const loadView = vi
      .spyOn(getTemplate('tap-choice')!, 'loadView')
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(loadViews(TAP)).rejects.toBeInstanceOf(ViewNotLoadedError);
    expect(hasViews(TAP)).toBe(false);
    await loadViews(TAP);
    expect(loadView).toHaveBeenCalledTimes(2);
    expect(hasViews(TAP)).toBe(true);
  });
});
