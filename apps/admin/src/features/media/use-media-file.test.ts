import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getMediaFile } from './media-api';
import { useMediaFile } from './use-media-file';

vi.mock('./media-api', () => ({ getMediaFile: vi.fn() }));

describe('useMediaFile', () => {
  const createObjectURL = vi.fn();
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    let count = 0;
    createObjectURL.mockReset().mockImplementation(() => `blob:${(count += 1)}`);
    revokeObjectURL.mockReset();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    vi.mocked(getMediaFile)
      .mockReset()
      .mockResolvedValue({ ok: true, data: new Blob(['x']) });
  });

  it('creates one address per file and releases it', async () => {
    const { result, rerender, unmount } = renderHook(({ id }) => useMediaFile(id), {
      initialProps: { id: 'a' },
    });
    expect(result.current).toEqual({ status: 'loading' });
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', url: 'blob:1' }));
    rerender({ id: 'a' });
    expect(createObjectURL).toHaveBeenCalledTimes(1);

    rerender({ id: 'b' });
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:1');
    expect(result.current).toEqual({ status: 'loading' });
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', url: 'blob:2' }));

    unmount();
    expect(revokeObjectURL).toHaveBeenLastCalledWith('blob:2');
  });

  it('creates nothing when the file arrives too late', async () => {
    const { unmount } = renderHook(() => useMediaFile('a'));
    unmount();
    await Promise.resolve();
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('reports a failed load and waits without an id', async () => {
    vi.mocked(getMediaFile).mockResolvedValue({ ok: false, errorKey: 'errors.generic' });
    const { result } = renderHook(() => useMediaFile('a'));
    await waitFor(() => expect(result.current).toEqual({ status: 'failed' }));

    vi.mocked(getMediaFile).mockClear();
    renderHook(() => useMediaFile(undefined));
    expect(getMediaFile).not.toHaveBeenCalled();
  });
});
