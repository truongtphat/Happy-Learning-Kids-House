import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SaveDraft } from './scene-autosave';
import { useSceneAutosave } from './use-scene-autosave';

const save = vi.fn<SaveDraft<string>>();
const saved = (draftUpdatedAt: string) => ({ ok: true as const, data: { draftUpdatedAt } });
const failed = (errorKey: string) => ({ ok: false as const, errorKey });
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function setup() {
  return renderHook(
    ({ value }) => useSceneAutosave(value, { value: 'a', draftUpdatedAt: 't0' }, save),
    {
      initialProps: { value: 'a' },
    },
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  save.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('useSceneAutosave', () => {
  it('waits one second after the last change, and sends the time of the last save', async () => {
    save.mockResolvedValueOnce(saved('t1')).mockResolvedValueOnce(saved('t2'));
    const { result, rerender } = setup();
    await wait(5_000);
    expect(save).not.toHaveBeenCalled();

    rerender({ value: 'b' });
    await wait(900);
    rerender({ value: 'c' });
    await wait(900);
    expect(save).not.toHaveBeenCalled();
    expect(result.current.state.status).toBe('saving');
    await wait(100);
    expect(save.mock.calls).toEqual([['c', 't0']]);
    expect(result.current.state.status).toBe('saved');

    rerender({ value: 'd' });
    await wait(1_000);
    expect(save).toHaveBeenLastCalledWith('d', 't1');
  });

  it('saves changes made while saving afterwards, never two at once', async () => {
    let finish: (result: ReturnType<typeof saved>) => void = () => undefined;
    save.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    save.mockResolvedValueOnce(saved('t2'));
    const { result, rerender } = setup();
    rerender({ value: 'b' });
    await wait(1_000);
    rerender({ value: 'c' });
    await wait(3_000);
    expect(save).toHaveBeenCalledTimes(1);
    finish(saved('t1'));
    await wait(1_000);
    expect(save).toHaveBeenLastCalledWith('c', 't1');
    expect(result.current.state.status).toBe('saved');
  });

  it('tries again after 5, 15 and 60 seconds without a connection', async () => {
    save.mockResolvedValue(failed('errors.offline'));
    const { result, rerender } = setup();
    rerender({ value: 'b' });
    await wait(1_000);
    expect(result.current.state.status).toBe('retrying');
    for (const [delay, calls] of [
      [5_000, 2],
      [15_000, 3],
      [60_000, 4],
    ] as const) {
      await wait(delay - 1);
      expect(save).toHaveBeenCalledTimes(calls - 1);
      await wait(1);
      expect(save).toHaveBeenCalledTimes(calls);
    }
    save.mockResolvedValue(saved('t1'));
    await wait(60_000);
    expect(result.current.state.status).toBe('saved');
  });

  it('stops after a change in another window until a newer draft is accepted', async () => {
    save.mockResolvedValueOnce(failed('scenes.changedElsewhere')).mockResolvedValue(saved('t9'));
    const { result, rerender } = setup();
    rerender({ value: 'b' });
    await wait(1_000);
    rerender({ value: 'c' });
    await wait(120_000);
    expect(result.current.state.status).toBe('conflict');
    expect(await result.current.saveAll()).toBeUndefined();
    expect(save).toHaveBeenCalledTimes(1);

    act(() => result.current.accept('newer', 't8'));
    rerender({ value: 'newer' });
    await wait(5_000);
    expect(save).toHaveBeenCalledTimes(1);
    rerender({ value: 'mine' });
    await wait(1_000);
    expect(save).toHaveBeenLastCalledWith('mine', 't8');
  });

  it('does not repeat a scene that was refused, but saves the next change', async () => {
    save.mockResolvedValueOnce(failed('scenes.errors.invalid')).mockResolvedValue(saved('t1'));
    const { result, rerender } = setup();
    rerender({ value: 'b' });
    await wait(120_000);
    expect(save).toHaveBeenCalledTimes(1);
    expect(result.current.state).toEqual({ status: 'failed', errorKey: 'scenes.errors.invalid' });
    rerender({ value: 'c' });
    await wait(1_000);
    expect(result.current.state.status).toBe('saved');
  });

  it('saves at once before publishing', async () => {
    save.mockResolvedValue(saved('t1'));
    const { result, rerender } = setup();
    rerender({ value: 'b' });
    await act(async () => expect(await result.current.saveAll()).toBe('t1'));
    await wait(5_000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('stops when the editor is left', async () => {
    const { rerender, unmount } = setup();
    rerender({ value: 'b' });
    unmount();
    await wait(5_000);
    expect(save).not.toHaveBeenCalled();
  });
});
