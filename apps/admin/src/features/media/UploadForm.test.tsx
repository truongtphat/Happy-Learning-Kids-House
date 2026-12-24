import '../../shared/i18n/i18n';

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { uploadMedia } from './media-api';
import { UploadForm } from './UploadForm';

vi.mock('./media-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./media-api')>()),
  uploadMedia: vi.fn(),
}));

const MB = 1024 * 1024;

describe('UploadForm', () => {
  beforeEach(() => {
    vi.mocked(uploadMedia).mockReset();
  });

  it('blocks an oversized image before calling the API and shows the limit', async () => {
    const onUploaded = vi.fn();
    render(<UploadForm onUploaded={onUploaded} />);

    const big = new File([new Uint8Array(2 * MB + 1)], 'big.png', { type: 'image/png' });
    await userEvent.upload(screen.getByLabelText('Choose files'), big);
    await userEvent.click(screen.getByRole('button', { name: 'Upload' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This file is larger than the limit (2 MB).',
    );
    expect(uploadMedia).not.toHaveBeenCalled();
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it('shows the mapped message when the server refuses the file', async () => {
    vi.mocked(uploadMedia).mockResolvedValue({ ok: false, errorKey: 'errors.unsupported_media' });
    render(<UploadForm onUploaded={vi.fn()} />);

    const file = new File(['not really a png'], 'tiny.png', { type: 'image/png' });
    await userEvent.upload(screen.getByLabelText('Choose files'), file);
    await userEvent.click(screen.getByRole('button', { name: 'Upload' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This file type is not supported.');
  });

  it('uploads several files; one failure does not stop the others', async () => {
    const onUploaded = vi.fn();
    vi.mocked(uploadMedia).mockImplementation(({ file }) =>
      Promise.resolve(
        file.name === 'bad.png'
          ? { ok: false, errorKey: 'errors.offline' }
          : { ok: true, data: {} as never },
      ),
    );
    render(<UploadForm onUploaded={onUploaded} />);

    await userEvent.upload(screen.getByLabelText('Choose files'), [
      new File(['a'], 'bad.png', { type: 'image/png' }),
      new File(['b'], 'red-apple.webp', { type: 'image/webp' }),
      new File(['c'], 'hello.mp3', { type: 'audio/mpeg' }),
    ]);
    const appleName = screen.getByLabelText('Picture name (red-apple.webp)');
    expect(appleName).toHaveValue('red apple');
    await userEvent.type(appleName, '!');
    await userEvent.selectOptions(screen.getByLabelText('Language'), 'vi');
    await userEvent.click(screen.getByRole('button', { name: 'Upload' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/^No connection/);
    expect(uploadMedia).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'image', name: 'red apple!', locale: undefined }),
    );
    expect(uploadMedia).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'audio', name: 'hello', locale: 'vi' }),
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByLabelText('Picture name (bad.png)')).toBeInTheDocument();
    expect(onUploaded).toHaveBeenCalledTimes(1);
  });

  it('offers the languages in order', async () => {
    render(<UploadForm onUploaded={vi.fn()} />);
    const sound = new File(['c'], 'hello.mp3', { type: 'audio/mpeg' });
    await userEvent.upload(screen.getByLabelText('Choose files'), sound);
    const field = screen.getByLabelText<HTMLSelectElement>('Language');
    expect(Array.from(field.options, (option) => option.text)).toEqual(['English', 'Vietnamese']);
  });

  it('accepts dropped files and refuses other types at once', () => {
    render(<UploadForm onUploaded={vi.fn()} />);

    fireEvent.drop(screen.getByText('Drop pictures or audio here'), {
      dataTransfer: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] },
    });

    expect(screen.getByRole('alert')).toHaveTextContent('This file type is not supported.');
    expect(screen.getByRole('button', { name: 'Upload' })).toBeDisabled();
  });
});
