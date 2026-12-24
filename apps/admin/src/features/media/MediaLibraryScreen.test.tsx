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
  getMediaFile: vi.fn(() => new Promise(() => undefined)),
}));

describe('MediaLibraryScreen', () => {
  beforeEach(() => {
    vi.mocked(listMedia).mockReset();
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'reviewer' });
  });

  it('offers the languages in order', async () => {
    vi.mocked(listMedia).mockResolvedValue({ ok: true, data: [] });
    render(<MediaLibraryScreen />);
    await screen.findByText('No media yet.');
    const field = screen.getByLabelText<HTMLSelectElement>('Language');
    expect(Array.from(field.options, (option) => option.text)).toEqual([
      'All',
      'English',
      'Vietnamese',
    ]);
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

  it('shows pictures and sounds by name and searches without accents', async () => {
    const asset = { bytes: 2048, durationMs: null };
    vi.mocked(listMedia).mockResolvedValue({
      ok: true,
      data: [
        {
          ...asset,
          id: '1',
          kind: 'image',
          r2Key: 'media/image/1.png',
          name: 'Quả táo',
          locale: null,
        },
        {
          ...asset,
          id: '2',
          kind: 'image',
          r2Key: 'media/image/cat.webp',
          name: null,
          locale: null,
        },
        {
          ...asset,
          id: '3',
          kind: 'audio',
          r2Key: 'media/audio/3.mp3',
          name: 'Hello',
          locale: 'en',
        },
      ],
    });
    render(<MediaLibraryScreen />);

    expect(await screen.findByText('Quả táo')).toBeInTheDocument();
    expect(screen.getByText('cat.webp')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Listen: Hello' })).toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox', { name: 'Find a picture' }), 'qua tao');
    expect(screen.getByText('Quả táo')).toBeInTheDocument();
    expect(screen.queryByText('cat.webp')).not.toBeInTheDocument();
    expect(screen.queryByText('Hello')).not.toBeInTheDocument();
  });

  it('shows the empty state when there is no media', async () => {
    vi.mocked(listMedia).mockResolvedValue({ ok: true, data: [] });
    render(<MediaLibraryScreen />);

    expect(await screen.findByText('No media yet.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Upload' })).not.toBeInTheDocument();
  });
});
