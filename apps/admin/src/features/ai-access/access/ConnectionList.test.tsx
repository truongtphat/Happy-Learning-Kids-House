import '../../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { endConnection, loadConnections } from '../ai-access-api';
import { ConnectionList } from './ConnectionList';
import { failed, ok } from './testing';

vi.mock('../ai-access-api');

const connection = (id: string, tool: string, name: string | null, email: string) => ({
  id,
  tool,
  staffId: id,
  name,
  email,
  connectedAt: '2026-12-25T08:00:00Z',
});

describe('ConnectionList', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(loadConnections).mockResolvedValue(
      ok([
        connection('c1', 'Claude Code', 'Lan', 'lan@example.com'),
        connection('c2', 'Codex', null, 'minh@example.com'),
      ]),
    );
  });

  it('names tool and person, and disconnects the right one', async () => {
    vi.mocked(endConnection).mockResolvedValue(ok(undefined));
    render(<ConnectionList />);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Disconnect: Codex, minh@example.com' }),
    );

    expect(endConnection).toHaveBeenCalledExactlyOnceWith('c2');
    expect(loadConnections).toHaveBeenCalledTimes(2);
  });

  it('says when it was already gone', async () => {
    vi.mocked(endConnection).mockResolvedValue(failed('aiAccess.errors.changed'));
    render(<ConnectionList />);
    await userEvent.click(await screen.findByRole('button', { name: /Claude Code/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This changed since you opened it.');
  });
});
