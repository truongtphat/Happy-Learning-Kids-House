import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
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
    await userEvent.upload(screen.getByLabelText('File'), big);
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
    await userEvent.upload(screen.getByLabelText('File'), file);
    await userEvent.click(screen.getByRole('button', { name: 'Upload' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This file type is not supported.');
  });
});
