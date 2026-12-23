import '../../../shared/i18n/i18n';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getMediaFile, listMedia, type MediaAsset } from '../../media/media-api';
import { ImagePathField, type ImagePathFieldProps } from './ImagePathField';

vi.mock('../../media/media-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../media/media-api')>()),
  getMediaFile: vi.fn(),
  listMedia: vi.fn(),
}));

const IMAGE_ASSETS: MediaAsset[] = [
  {
    id: '1',
    kind: 'image',
    bytes: 10,
    durationMs: null,
    name: null,
    locale: null,
    r2Key: 'cat-1.webp',
  },
  {
    id: '2',
    kind: 'image',
    bytes: 20,
    durationMs: null,
    name: null,
    locale: null,
    r2Key: 'dog-2.png',
  },
];

function renderField(overrides: Partial<ImagePathFieldProps> = {}) {
  const onChange = vi.fn();
  render(
    <ImagePathField
      label="Image"
      value={undefined}
      readOnly={false}
      onChange={onChange}
      {...overrides}
    />,
  );
  return { onChange };
}

describe('ImagePathField', () => {
  beforeEach(() => {
    vi.mocked(listMedia).mockReset();
    vi.mocked(getMediaFile).mockResolvedValue({ ok: false, errorKey: 'errors.generic' });
  });

  it('shows uploaded images as options', async () => {
    vi.mocked(listMedia).mockResolvedValue({ ok: true, data: IMAGE_ASSETS });
    renderField();

    expect(await screen.findByRole('option', { name: 'cat-1.webp' })).toHaveValue('cat-1.webp');
    expect(screen.getByRole('option', { name: 'dog-2.png' })).toHaveValue('dog-2.png');
    expect(listMedia).toHaveBeenCalledWith({ kind: 'image' });
  });

  it('picking an option reports the key', async () => {
    vi.mocked(listMedia).mockResolvedValue({ ok: true, data: IMAGE_ASSETS });
    const { onChange } = renderField();

    await screen.findByRole('option', { name: 'cat-1.webp' });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'cat-1.webp' } });

    expect(onChange).toHaveBeenCalledWith('cat-1.webp');
  });

  it('shows names and stores only the file name, which is what publishing accepts', async () => {
    const stored = { ...IMAGE_ASSETS[0]!, name: 'Red apple', r2Key: 'media/image/123.png' };
    vi.mocked(listMedia).mockResolvedValue({ ok: true, data: [stored] });
    const { onChange } = renderField({ value: 'not-uploaded.webp' });

    await screen.findByRole('option', { name: 'Red apple' });
    expect(screen.getByRole('combobox')).toHaveValue('not-uploaded.webp');
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '123.png' } });

    expect(onChange).toHaveBeenCalledWith('123.png');
  });

  it('choosing none clears the value', async () => {
    vi.mocked(listMedia).mockResolvedValue({ ok: true, data: IMAGE_ASSETS });
    const { onChange } = renderField({ value: 'cat-1.webp' });

    await screen.findByRole('option', { name: 'cat-1.webp' });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '' } });

    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it('typed value still works', async () => {
    vi.mocked(listMedia).mockResolvedValue({ ok: true, data: [] });
    const typed = renderField();
    fireEvent.change(screen.getByRole('textbox', { name: 'Image' }), {
      target: { value: 'seed-cat.webp' },
    });
    expect(typed.onChange).toHaveBeenLastCalledWith('seed-cat.webp');
  });

  it('clearing the typed value reports undefined', async () => {
    vi.mocked(listMedia).mockResolvedValue({ ok: true, data: [] });
    const cleared = renderField({ value: 'seed-cat.webp' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Image' }), { target: { value: '' } });
    expect(cleared.onChange).toHaveBeenLastCalledWith(undefined);
  });

  it('falls back to the text input when the list fails', async () => {
    vi.mocked(listMedia).mockResolvedValue({ ok: false, errorKey: 'error.generic' });
    renderField();

    await waitFor(() => expect(listMedia).toHaveBeenCalled());
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Image' })).toBeInTheDocument();
  });

  it('read only disables both', async () => {
    vi.mocked(listMedia).mockResolvedValue({ ok: true, data: IMAGE_ASSETS });
    renderField({ readOnly: true });

    await screen.findByRole('option', { name: 'cat-1.webp' });
    expect(screen.getByRole('textbox', { name: 'Image' })).toBeDisabled();
    expect(screen.getByRole('combobox')).toBeDisabled();
  });
});
