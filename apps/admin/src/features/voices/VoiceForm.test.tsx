import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VoiceForm } from './VoiceForm';
import { createVoice, updateVoice } from './voices-api';

vi.mock('./voices-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./voices-api')>()),
  createVoice: vi.fn(),
  updateVoice: vi.fn(),
}));

const SAVED = { ok: true as const, data: {} as never };

function renderForm(voice?: Parameters<typeof VoiceForm>[0]['voice']) {
  const onSaved = vi.fn();
  render(<VoiceForm voice={voice} onSaved={onSaved} onCancel={vi.fn()} />);
  return { onSaved };
}

describe('VoiceForm', () => {
  beforeEach(() => {
    vi.mocked(createVoice).mockReset();
    vi.mocked(updateVoice).mockReset();
  });

  it('offers the languages in order', () => {
    renderForm();
    const field = screen.getByLabelText<HTMLSelectElement>('Language');
    expect(Array.from(field.options, (option) => option.text)).toEqual(['English', 'Vietnamese']);
  });

  it('requires a provider voice id for a text-to-speech voice and does not call the API', async () => {
    vi.mocked(createVoice).mockResolvedValue(SAVED);
    renderForm();

    await userEvent.type(screen.getByLabelText('Name'), 'Narrator');
    await userEvent.selectOptions(screen.getByLabelText('Kind'), 'tts');
    await userEvent.click(screen.getByRole('button', { name: 'Save voice' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A text-to-speech voice needs a provider voice id.',
    );
    expect(createVoice).not.toHaveBeenCalled();
  });

  it('refuses a provider voice id on a human voice', async () => {
    vi.mocked(createVoice).mockResolvedValue(SAVED);
    renderForm();

    await userEvent.type(screen.getByLabelText('Name'), 'Mia');
    await userEvent.selectOptions(screen.getByLabelText('Kind'), 'tts');
    await userEvent.type(screen.getByLabelText('Provider voice id'), 'prov-1');
    await userEvent.selectOptions(screen.getByLabelText('Kind'), 'human');
    await userEvent.click(screen.getByRole('button', { name: 'Save voice' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A human voice must not have a provider voice id. Clear it first.',
    );
    expect(createVoice).not.toHaveBeenCalled();
  });

  it('submits a text-to-speech voice with its provider id and a null sample url', async () => {
    vi.mocked(createVoice).mockResolvedValue(SAVED);
    const { onSaved } = renderForm();

    await userEvent.type(screen.getByLabelText('Name'), '  Narrator ');
    await userEvent.selectOptions(screen.getByLabelText('Kind'), 'tts');
    await userEvent.type(screen.getByLabelText('Provider voice id'), 'prov-1');
    await userEvent.click(screen.getByRole('button', { name: 'Save voice' }));

    expect(createVoice).toHaveBeenCalledWith({
      name: 'Narrator',
      locale: 'en',
      kind: 'tts',
      ttsProviderVoice: 'prov-1',
      accent: null,
      sampleUrl: null,
    });
    expect(onSaved).toHaveBeenCalled();
  });

  it('updates an existing voice and sends its stored sample url back unchanged', async () => {
    vi.mocked(updateVoice).mockResolvedValue(SAVED);
    renderForm({
      id: 'voice-1',
      name: 'Old name',
      locale: 'vi',
      kind: 'human',
      accent: null,
      ttsProviderVoice: null,
      sampleUrl: 'https://media.example.test/sample.mp3',
      active: true,
    });

    await userEvent.clear(screen.getByLabelText('Name'));
    await userEvent.type(screen.getByLabelText('Name'), 'New name');
    await userEvent.click(screen.getByRole('button', { name: 'Save voice' }));

    expect(updateVoice).toHaveBeenCalledWith('voice-1', {
      name: 'New name',
      locale: 'vi',
      kind: 'human',
      ttsProviderVoice: null,
      accent: null,
      sampleUrl: 'https://media.example.test/sample.mp3',
    });
  });
});
