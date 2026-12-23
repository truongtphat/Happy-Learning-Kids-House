import '../i18n/i18n';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ListenButton } from './ListenButton';

describe('ListenButton', () => {
  const play = vi.fn();

  beforeEach(() => {
    play.mockReset().mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('plays the sound and releases it when the button goes away', async () => {
    const release = vi.fn();
    const openSource = vi.fn().mockResolvedValue({ url: 'blob:sound', release });
    const { unmount } = render(<ListenButton name="Mia" openSource={openSource} />);
    expect(openSource).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Listen: Mia' }));
    expect(play).toHaveBeenCalledTimes(1);
    expect(release).not.toHaveBeenCalled();

    unmount();
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('says so when the sound cannot be loaded or played', async () => {
    const openSource = vi.fn().mockResolvedValue(undefined);
    render(<ListenButton name="Mia" openSource={openSource} />);
    await userEvent.click(screen.getByRole('button', { name: 'Listen: Mia' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.');

    openSource.mockResolvedValue({ url: 'blob:broken' });
    play.mockRejectedValue(new Error('not supported'));
    await userEvent.click(screen.getByRole('button', { name: 'Listen: Mia' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.');
  });
});
