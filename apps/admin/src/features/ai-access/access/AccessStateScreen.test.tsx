import '../../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loadConnections, loadMe } from '../ai-access-api';
import { MyAccessScreen } from './MyAccessScreen';
import { ME, ok } from './testing';

vi.mock('../ai-access-api');

const show = (changes: Partial<typeof ME>) => {
  vi.mocked(loadMe).mockResolvedValue(ok({ ...ME, ...changes }));
  render(<MyAccessScreen />);
};

describe('what a person sees after sign-in', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(loadConnections).mockResolvedValue(ok([]));
  });

  it('waiting: the check word and whom to tell', async () => {
    show({ accessState: 'waiting', checkWord: 'river stone' });
    expect(await screen.findByText('Your request is waiting.')).toBeInTheDocument();
    expect(screen.getByText(/Your check word: river stone\. Tell it/)).toBeInTheDocument();
    expect(screen.queryByText('How to connect')).not.toBeInTheDocument();
  });

  it('declined: the reason', async () => {
    show({ accessState: 'declined', note: 'Please call me first.' });
    expect(await screen.findByText('Reason: Please call me first.')).toBeInTheDocument();
  });

  it('paused: the work is kept', async () => {
    show({ accessState: 'paused', areas: [] });
    expect(await screen.findByText(/Your access is paused/)).toBeInTheDocument();
  });

  it('approved: the areas and how to connect', async () => {
    show({});
    expect(await screen.findByText(/make drafts for: Scenes\./)).toBeInTheDocument();
    expect(screen.getByText(/^claude mcp add --transport http dreamylearn/)).toBeInTheDocument();
    expect(await screen.findByText('No AI tool is connected.')).toBeInTheDocument();
  });

  it('an author without areas is told to ask', async () => {
    show({ role: 'author', accessState: null, areas: [] });
    expect(await screen.findByText(/Ask an admin/)).toBeInTheDocument();
  });
});
