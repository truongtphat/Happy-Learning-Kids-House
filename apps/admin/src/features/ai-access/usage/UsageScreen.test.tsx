import '../../../shared/i18n/i18n';

import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSession } from '../../session/session';
import { failed, ok } from '../access/testing';
import { loadUsage } from '../ai-access-api';
import { buildUsage, buildUsageTotal, buildUsageWork } from './testing';
import { UsageScreen } from './UsageScreen';

vi.mock('../ai-access-api');
vi.mock('../../session/session', () => ({ useSession: vi.fn() }));

const NAME = '=1+1 <b>Lan</b>';
const USAGE = buildUsage({
  totals: [
    buildUsageTotal({ person: NAME, day: '2026-12-24', calls: 12, problems: 3 }),
    buildUsageTotal({ person: NAME, client: 'Claude Code', day: '2026-12-25', calls: 8 }),
  ],
  problems: [
    { tool: 'create_lesson', code: 'unknown_goal', count: 3 },
    { tool: 'get_guide', code: 'brand_new_code', count: 1 },
  ],
  work: [
    buildUsageWork({ person: NAME, made: 12, accepted: 8, declined: 2, withdrawn: 2, rounds: 12 }),
  ],
});

function signIn(role: string) {
  vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role } as ReturnType<
    typeof useSession
  >);
}

const region = (name: string) => within(screen.getByRole('region', { name }));

describe('UsageScreen', () => {
  beforeEach(() => {
    signIn('admin');
    vi.mocked(loadUsage).mockResolvedValue(ok(USAGE));
  });

  it('shows shares together with their numbers, and withdrawn work', async () => {
    render(<UsageScreen />);
    expect(await screen.findByText('80%')).toBeInTheDocument();
    expect(screen.getByText('8 of 10')).toBeInTheDocument();
    expect(screen.getByText('15%')).toBeInTheDocument();
    expect(screen.getByText('2 of them taken back')).toBeInTheDocument();
  });

  it('shows names as plain text', async () => {
    render(<UsageScreen />);
    const row = (await screen.findByText(NAME)).closest('tr')!;
    expect(row).toHaveTextContent(`${NAME}201282201.5`);
  });

  it('tells a day of the bars by pointer and by keyboard, and all of them as a table', async () => {
    render(<UsageScreen />);
    expect(await screen.findByText('12 calls in all')).toBeInTheDocument();
    const bars = screen.getByRole('group', { name: /^Codex/ });
    fireEvent.pointerEnter(bars.querySelector('[data-day="2026-12-24"]')!);
    expect(screen.getByText('12 calls on Dec 24')).toBeInTheDocument();
    fireEvent.pointerLeave(bars);

    bars.focus();
    expect(await screen.findByText('0 calls on Dec 25')).toBeInTheDocument();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByText('12 calls on Dec 24')).toBeInTheDocument();
    expect(region('Calls per day').getAllByRole('row', { hidden: true })).toHaveLength(3);
  });

  it('explains known problems and shows new codes as they are', async () => {
    render(<UsageScreen />);
    await screen.findByText('80%');
    const [, known, unknown] = region('Most frequent problems').getAllByRole('row');
    expect(known).toHaveTextContent(/goal.*3.*create_lesson.*lessons/i);
    expect(unknown).toHaveTextContent('brand_new_code');
  });

  it('asks again for another period', async () => {
    render(<UsageScreen />);
    await userEvent.click(await screen.findByRole('button', { name: '7 days' }));
    const [from, to] = vi.mocked(loadUsage).mock.lastCall!;
    expect(Date.parse(to) - Date.parse(from)).toBe(6 * 24 * 60 * 60 * 1000);
  });

  it('shows contributors only their own numbers, without a list of people', async () => {
    signIn('contributor');
    render(<UsageScreen />);
    expect(await screen.findByText('80%')).toBeInTheDocument();
    expect(screen.getByText('These are your own numbers.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'People' })).not.toBeInTheDocument();
  });

  it('says when nothing was called, and when loading fails', async () => {
    vi.mocked(loadUsage).mockResolvedValueOnce(ok(buildUsage()));
    const { unmount } = render(<UsageScreen />);
    expect(await screen.findByText('No AI tool was used in this time.')).toBeInTheDocument();
    unmount();
    vi.mocked(loadUsage).mockResolvedValueOnce(failed('errors.generic'));
    render(<UsageScreen />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
