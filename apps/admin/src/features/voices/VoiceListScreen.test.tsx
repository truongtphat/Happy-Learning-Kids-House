import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSession } from '../session/session';
import { VoiceListScreen } from './VoiceListScreen';
import { listVoices } from './voices-api';

vi.mock('../session/session', () => ({ useSession: vi.fn() }));
vi.mock('./voices-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./voices-api')>()),
  listVoices: vi.fn(),
  deactivateVoice: vi.fn(),
}));

const VOICE = {
  id: 'voice-1',
  name: 'Mia',
  locale: 'en',
  kind: 'human',
  accent: 'Northern',
  ttsProviderVoice: null,
  sampleUrl: null,
  active: true,
};

function signInAs(role: string) {
  vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role });
}

describe('VoiceListScreen', () => {
  beforeEach(() => {
    vi.mocked(listVoices).mockReset();
    vi.mocked(listVoices).mockResolvedValue({ ok: true, data: [VOICE] });
  });

  it.each(['author', 'reviewer'])('is read-only for %s', async (role) => {
    signInAs(role);
    render(<VoiceListScreen />);

    expect(await screen.findByText('Mia')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit Mia' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Deactivate Mia' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'New voice' })).not.toBeInTheDocument();
  });

  it('shows edit and deactivate buttons to an admin', async () => {
    signInAs('admin');
    render(<VoiceListScreen />);

    expect(await screen.findByRole('button', { name: 'Edit Mia' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Deactivate Mia' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New voice' })).toBeInTheDocument();
  });
});
