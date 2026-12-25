import '../../../shared/i18n/i18n';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loadSettings, saveSettings } from '../ai-access-api';
import { AccessSwitch } from './AccessSwitch';
import { ok } from './testing';

vi.mock('../ai-access-api');

describe('AccessSwitch', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(saveSettings).mockResolvedValue(ok({ accessOn: true, requestsOn: false }));
  });

  it('asks once before everything stops', async () => {
    vi.mocked(loadSettings).mockResolvedValue(ok({ accessOn: true, requestsOn: true }));
    render(<AccessSwitch />);
    await userEvent.click(await screen.findByRole('button', { name: 'Turn off all AI access' }));
    expect(saveSettings).not.toHaveBeenCalled();
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Turn off' }),
    );

    expect(saveSettings).toHaveBeenCalledWith({ accessOn: false, requestsOn: false });
  });

  it('turns on without opening the door for new people', async () => {
    vi.mocked(loadSettings).mockResolvedValue(ok({ accessOn: false, requestsOn: false }));
    render(<AccessSwitch />);
    expect(await screen.findByText('AI access is off')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Turn on AI access' }));

    expect(saveSettings).toHaveBeenCalledWith({ accessOn: true, requestsOn: false });
  });
});
