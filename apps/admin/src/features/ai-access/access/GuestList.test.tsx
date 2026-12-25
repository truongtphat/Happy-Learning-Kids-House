import '../../../shared/i18n/i18n';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { addGuest, endGuest, loadGuests } from '../ai-access-api';
import { GuestList } from './GuestList';
import { GUEST, ok } from './testing';

vi.mock('../ai-access-api');

const KEY = 'the-secret-of-the-guest';

describe('GuestList', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(loadGuests).mockResolvedValue(ok([GUEST]));
  });

  it('needs name, area and terms, and shows the key once, apart from the steps', async () => {
    vi.mocked(addGuest).mockResolvedValue(
      ok({ id: 'guest-2', key: KEY, expiresAt: '2027-01-24T08:00:00Z' }),
    );
    render(<GuestList />);
    await userEvent.click(screen.getByRole('button', { name: 'New guest access' }));
    const dialog = within(screen.getByRole('dialog'));
    const make = dialog.getByRole('button', { name: 'Make key' });
    await userEvent.type(dialog.getByLabelText('Name of the guest'), 'Hoa');
    await userEvent.click(dialog.getByLabelText('Art corner'));
    await userEvent.selectOptions(dialog.getByLabelText('How long'), 'Valid for 30 days');
    expect(make).toBeDisabled();
    await userEvent.click(dialog.getByLabelText('This person accepted the contributor terms.'));
    await userEvent.click(make);

    expect(addGuest).toHaveBeenCalledWith({
      name: 'Hoa',
      areas: ['coloring'],
      days: 30,
      acceptedTerms: true,
    });
    expect(await screen.findAllByText(new RegExp(KEY))).toHaveLength(1);
    expect(screen.getByText(/\.mcp\.json/)).toHaveTextContent('${DREAMYLEARN_KEY}');
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(KEY);

    await userEvent.click(screen.getByRole('button', { name: 'I copied the key' }));
    expect(screen.queryByText(new RegExp(KEY))).not.toBeInTheDocument();
  });

  it('ends access after one question', async () => {
    vi.mocked(endGuest).mockResolvedValue(ok(undefined));
    render(<GuestList />);
    await userEvent.click(await screen.findByRole('button', { name: 'End access: Hoa' }));
    expect(endGuest).not.toHaveBeenCalled();
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'End access' }),
    );

    expect(endGuest).toHaveBeenCalledWith('guest-1');
    expect(loadGuests).toHaveBeenCalledTimes(2);
  });

  it('shows expired and ended guests without a button', async () => {
    vi.mocked(loadGuests).mockResolvedValue(
      ok([
        { ...GUEST, expiresAt: '2026-01-01T08:00:00Z' },
        { ...GUEST, id: 'guest-3', endedAt: '2026-12-21T08:00:00Z' },
      ]),
    );
    render(<GuestList />);

    expect(await screen.findByText(/Expired · Never used/)).toBeInTheDocument();
    expect(screen.getByText(/Ended · Never used/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /End access/ })).not.toBeInTheDocument();
  });
});
