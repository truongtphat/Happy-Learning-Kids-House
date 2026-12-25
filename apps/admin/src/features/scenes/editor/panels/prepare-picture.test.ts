import { describe, expect, it, vi } from 'vitest';

import { encodeWithin, fitSize, readPicture } from './prepare-picture';

const blob = (kilobytes: number, type = 'image/webp') =>
  new Blob([new Uint8Array(kilobytes * 1024)], { type });

describe('prepare-picture', () => {
  it('shrinks to the size that is needed, and never enlarges', () => {
    expect(fitSize('background', 3200, 1800)).toEqual({ width: 1600, height: 900 });
    expect(fitSize('friend', 1000, 2000)).toEqual({ width: 256, height: 512 });
    expect(fitSize('friend', 300, 200)).toEqual({ width: 300, height: 200 });
  });

  it('tries a lower quality when the file is too large', async () => {
    const file = blob(20);
    const encode = vi.fn().mockResolvedValueOnce(blob(40)).mockResolvedValueOnce(file);
    expect(await encodeWithin('friend', encode)).toEqual({ ok: true, file });
    expect(encode.mock.calls).toEqual([[0.85], [0.75]]);
  });

  it('gives up with a reason', async () => {
    const encode = vi.fn().mockResolvedValue(blob(121));
    expect(await encodeWithin('background', encode)).toEqual({
      ok: false,
      errorKey: 'scenes.errors.tooDetailed',
    });
    expect(encode).toHaveBeenCalledTimes(3);
    expect(await encodeWithin('friend', async () => blob(1, 'image/png'))).toEqual({
      ok: false,
      errorKey: 'scenes.errors.cannotPrepare',
    });
  });

  it('refuses files it cannot use', async () => {
    expect(
      await readPicture(new File(['x'], 'a.gif', { type: 'image/gif' }), 'friend'),
    ).toBeUndefined();
    expect(
      await readPicture(new File(['x'], 'a.png', { type: 'image/png' }), 'friend'),
    ).toBeUndefined();
  });
});
