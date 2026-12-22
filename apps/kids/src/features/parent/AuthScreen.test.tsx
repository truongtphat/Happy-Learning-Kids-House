import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import en from '../../locales/en.json';
import vietnamese from '../../locales/vi.json';
import { AuthScreen } from './AuthScreen';
import { CONSENT_VERSION } from './consent-version';

const client = { POST: vi.fn() };
vi.mock('../../shared/api/api-client', () => ({ getApiClient: () => client }));

beforeEach(() => {
  client.POST.mockReset().mockResolvedValue({
    data: undefined,
    error: { errors: ['consent_outdated'] },
    response: new Response(null, { status: 400 }),
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

async function openRegister() {
  render(<AuthScreen />);
  await userEvent.click(screen.getByRole('tab', { name: /create account/i }));
}

describe('AuthScreen', () => {
  it('linksThePrivacyNoticeNextToTheConsentBox', async () => {
    vi.stubEnv('VITE_PRIVACY_URL', 'https://example.com/privacy/');
    await openRegister();

    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(screen.getByRole('link', { name: /privacy notice/i })).toHaveAttribute(
      'href',
      'https://example.com/privacy/',
    );
  });

  it('showsNoLinkUntilItsAddressIsConfigured', async () => {
    vi.stubEnv('VITE_PRIVACY_URL', '');
    await openRegister();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('sendsTheVersionOfTheConsentTextItShowed', async () => {
    await openRegister();
    await userEvent.type(screen.getByLabelText(/email/i), 'parent@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'a-long-password');
    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(client.POST).toHaveBeenCalledWith('/auth/register', {
      body: expect.objectContaining({ consent: true, consentVersion: CONSENT_VERSION }),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(en.account.errors.consent_outdated);
  });
});

// If this fails, the consent text changed: add a new version here, in consent-version.ts and in the
// API's ConsentVersions.cs, so each stored consent still points at the text the parent saw.
describe('consent text', () => {
  it('matchesItsVersion', () => {
    expect([CONSENT_VERSION, en.account.consent, vietnamese.account.consent]).toEqual([
      '2026-12-22',
      "I am the parent or guardian. I agree that DreamyLearn stores my child's nickname, avatar and learning progress.",
      'Tôi là phụ huynh hoặc người giám hộ. Tôi đồng ý để DreamyLearn lưu biệt danh, ảnh đại diện và tiến độ học của con tôi.',
    ]);
  });
});
