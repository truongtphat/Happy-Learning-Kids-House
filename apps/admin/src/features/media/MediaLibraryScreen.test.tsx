import '../../shared/i18n/i18n';

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSession } from '../session/session';
import { listMedia } from './media-api';
import { MediaLibraryScreen } from './MediaLibraryScreen';

vi.mock('../session/session', () => ({ useSession: vi.fn() }));
vi.mock('./media-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./media-api')>()),
  listMedia: vi.fn(),
  uploadMedia: vi.fn(),
}));

describe('MediaLibraryScreen', () => {
  beforeEach(() => {
    vi.mocked(listMedia).mockReset();
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'reviewer' });
  });

  it('asks for the kind filter when the selection changes', async () => {
    vi.mocked(listMedia).mockResolvedValue({ ok: true, data: [] });
    render(<MediaLibraryScreen />);

    await screen.findByText('No media yet.');
    await userEvent.selectOptions(screen.getByLabelText('Kind'), 'audio');

    await waitFor(() =>
      expect(listMedia).toHaveBeenLastCalledWith({ kind: 'audio', locale: undefined }),
    );
  });

  it('asks for the locale filter when the selection changes', async () => {
    vi.mocked(listMedia).mockResolvedValue({ ok: true, data: [] });
    render(<MediaLibraryScreen />);

    await screen.findByText('No media yet.');
    await userEvent.selectOptions(screen.getByLabelText('Language'), 'vi');

    await waitFor(() =>
      expect(listMedia).toHaveBeenLastCalledWith({ kind: undefined, locale: 'vi' }),
    );
  });

  it('shows the empty state when there is no media', async () => {
    vi.mocked(listMedia).mockResolvedValue({ ok: true, data: [] });
    render(<MediaLibraryScreen />);

    expect(await screen.findByText('No media yet.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Upload' })).not.toBeInTheDocument();
  });
});
