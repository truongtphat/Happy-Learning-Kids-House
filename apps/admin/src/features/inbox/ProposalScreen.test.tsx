import '../../shared/i18n/i18n';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listLevels } from '../lessons/lessons-api';
import { useSession } from '../session/session';
import {
  acceptProposal,
  CHANGED_SINCE,
  declineProposal,
  getProposal,
  type Proposal,
} from './inbox-api';
import { ProposalScreen } from './ProposalScreen';
import { ok, PROPOSAL_ITEM, proposalOf } from './testing';

vi.mock('../session/session', () => ({ useSession: vi.fn() }));
vi.mock('../lessons/lessons-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lessons/lessons-api')>()),
  listLevels: vi.fn(),
}));
vi.mock('../media/MediaPicture', () => ({
  MediaPicture: ({ mediaId }: { mediaId: string }) => <p>picture {mediaId}</p>,
}));
vi.mock('../scenes/editor/canvas/SceneFrame', () => ({
  SceneFrame: ({ handles }: { handles?: unknown }) => (
    <p>{handles ? 'scene to change' : 'scene to look at'}</p>
  ),
}));
vi.mock('./inbox-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./inbox-api')>()),
  getProposal: vi.fn(),
  acceptProposal: vi.fn(),
  declineProposal: vi.fn(),
}));

const IDEA = { title: 'A music island', text: 'Tap rhythms.\n<b>Not code</b>' };
const SCENE = {
  name: { en: 'Quiet pond', vi: 'Ao yên tĩnh' },
  scene: {
    schemaVersion: 1,
    outfit: { head: 'none', scarf: 'teal', backpack: 'green' },
    friends: [],
    cheer: { kind: 'leaves', crossing: null },
    background: 'pond.webp',
  },
  copyOf: null,
};

function Address() {
  return <p>at {useLocation().pathname}</p>;
}

function open(proposal: Proposal) {
  vi.mocked(getProposal).mockResolvedValue(ok(proposal));
  return render(
    <MemoryRouter initialEntries={['/inbox/p1']}>
      <Routes>
        <Route path="/inbox/:proposalId" element={<ProposalScreen />} />
        <Route path="*" element={<Address />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('VITE_KIDS_ORIGIN', 'http://kids.test');
  vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'admin' });
});

describe('what is shown', () => {
  it('shows an idea as plain text', async () => {
    open(proposalOf('idea', IDEA));
    expect(await screen.findByText(/<b>Not code<\/b>/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep this idea' })).toBeInTheDocument();
  });

  it('shows a scene without handles, and both names', async () => {
    open(proposalOf('scene', SCENE));
    expect(await screen.findByText('scene to look at')).toBeInTheDocument();
    expect(screen.getByText('Quiet pond')).toBeInTheDocument();
    expect(screen.getByText('Ao yên tĩnh')).toBeInTheDocument();
  });

  it('shows a coloring picture that is not in the library yet', async () => {
    const content = { name: { en: 'Turtle', vi: 'Rùa' }, theme: 'sea', picture: 'a.webp' };
    open(
      proposalOf('coloring-picture', content, {
        pictures: [{ file: 'a.webp', mediaId: 'm1', source: 'Own work', drawnWith: 'Gemini' }],
      }),
    );
    expect(await screen.findAllByText('picture m1')).toHaveLength(2);
    expect(screen.getByText('Source: Own work')).toBeInTheDocument();
    expect(screen.getByText('Rùa')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try it on the desk' })).toBeInTheDocument();
  });

  it('shows crayons with colors and sizes', async () => {
    const box = { id: 'soft', name: { en: 'Soft', vi: 'Dịu' }, colors: ['#d8433b'], shown: false };
    open(proposalOf('crayons', { boxes: [box], sizes: [12, 48] }));
    expect(await screen.findByText('#d8433b')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Crayon sizes' })).toHaveTextContent('1248');
  });

  it('shows levels before and after', async () => {
    const level = (id: string, en: string) => ({
      id,
      islandId: 'i1',
      islandSlug: 'math',
      islandName: { en: 'Math Island', vi: 'Đảo Toán' },
      title: { en, vi: en },
      contentLanguage: null,
    });
    vi.mocked(listLevels).mockResolvedValue(ok([level('a', 'Up to 10'), level('b', 'Up to 20')]));
    open(proposalOf('level', { island: 'math', order: ['b', 'a'] }));

    expect(await screen.findByRole('region', { name: 'Now' })).toHaveTextContent(
      'Up to 10Up to 20',
    );
    expect(screen.getByRole('region', { name: 'After accepting' })).toHaveTextContent(
      'Up to 20Up to 10',
    );
    expect(screen.getByRole('button', { name: 'Use this order' })).toBeInTheDocument();
    expect(screen.getByText(/Only levels without lessons can move/)).toBeInTheDocument();
  });
});

describe('deciding', () => {
  it('accepts exactly what is shown and opens the editor', async () => {
    const accepted = proposalOf('scene', SCENE, { madeId: 's9' });
    vi.mocked(acceptProposal).mockResolvedValue(ok(accepted));
    open(proposalOf('scene', SCENE));
    await userEvent.click(await screen.findByRole('button', { name: 'Accept as draft' }));

    expect(acceptProposal).toHaveBeenCalledWith('p1', 'hash-1', false);
    expect(await screen.findByText('at /scenes/s9')).toBeInTheDocument();
  });

  it('asks once more when something newer exists', async () => {
    vi.mocked(acceptProposal).mockResolvedValue(ok(proposalOf('idea', IDEA)));
    open(proposalOf('idea', IDEA, { hasNewerState: true }));
    await userEvent.click(await screen.findByRole('button', { name: 'Keep this idea' }));
    expect(acceptProposal).not.toHaveBeenCalled();

    const dialog = within(screen.getByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Keep this idea' }));
    expect(acceptProposal).toHaveBeenCalledWith('p1', 'hash-1', true);
  });

  it('shows the newest one when it changed meanwhile', async () => {
    vi.mocked(acceptProposal).mockResolvedValue({ ok: false, errorKey: CHANGED_SINCE });
    open(proposalOf('idea', IDEA));
    await screen.findByText(/Tap rhythms/);
    vi.mocked(getProposal).mockResolvedValue(
      ok(proposalOf('idea', { ...IDEA, text: 'Something else' }, { contentHash: 'hash-2' })),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Keep this idea' }));

    expect(await screen.findByText('Something else')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('please look again');
    await userEvent.click(screen.getByRole('button', { name: 'Keep this idea' }));
    expect(acceptProposal).toHaveBeenLastCalledWith('p1', 'hash-2', false);
  });

  it('declines only with a reason', async () => {
    vi.mocked(declineProposal).mockResolvedValue(ok(proposalOf('idea', IDEA)));
    open(proposalOf('idea', IDEA));
    await userEvent.click(await screen.findByRole('button', { name: 'Decline' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByRole('button', { name: 'Decline' })).toBeDisabled();
    await userEvent.type(dialog.getByRole('textbox'), ' Too long ');
    await userEvent.click(dialog.getByRole('button', { name: 'Decline' }));

    expect(declineProposal).toHaveBeenCalledWith('p1', 'Too long');
    expect(await screen.findByText('at /inbox')).toBeInTheDocument();
  });

  it('cannot accept what has a problem, and says why', async () => {
    const problems = [{ code: 'too_many_scenes', path: 'scene', text: 'x' }];
    open(proposalOf('scene', SCENE, { problems }));
    expect(await screen.findByRole('button', { name: 'Accept as draft' })).toBeDisabled();
    expect(screen.getByText('There is no room for another scene.')).toBeInTheDocument();
  });

  it('gives contributors nothing to decide', async () => {
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'contributor' });
    open(
      proposalOf('idea', IDEA, {
        proposal: { ...PROPOSAL_ITEM, status: 'declined', note: 'Not now' },
      }),
    );
    expect(await screen.findByText('Reason: Not now')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
