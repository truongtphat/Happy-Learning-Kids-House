import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getMediaFile } from './media-api';
import { MediaPicture } from './MediaPicture';

vi.mock('./media-api', () => ({ getMediaFile: vi.fn() }));

describe('MediaPicture', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the name when the picture cannot be loaded', async () => {
    vi.mocked(getMediaFile).mockResolvedValue({ ok: false, errorKey: 'errors.generic' });
    render(<MediaPicture mediaId="a" name="Red apple" />);
    expect(await screen.findByText('Red apple')).toBeInTheDocument();
  });

  it('waits until it is near the screen', () => {
    vi.mocked(getMediaFile).mockClear();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    render(<MediaPicture mediaId="a" name="Red apple" />);
    expect(getMediaFile).not.toHaveBeenCalled();
  });
});
