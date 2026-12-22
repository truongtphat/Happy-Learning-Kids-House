import 'fake-indexeddb/auto';

import { buildCatalog } from '@dreamylearn/lesson-schema/testing';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { appRoutes } from '../../app/routes';
import { getActiveChildId, setActiveChildId } from '../progress/active-child';
import { progressDatabase } from '../progress/db';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { runSync } from '../sync/run-sync';
import {
  applyServerAccess,
  getLinkedChildId,
  getStoredAccess,
  savePassEnd,
  setLinkedChildId,
} from './access-store';

const CHILD = 'child-1';
const PIN = '493817';
const HASH =
  'pbkdf2-sha256$1000$MDEyMzQ1Njc4OWFiY2RlZg==$3BlO9bDf6ett/AP3hWl17hF7MtZMnoQajntjCTip4rQ=';
const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

const client = { POST: vi.fn() };
vi.mock('../../shared/api/api-client', () => ({ getApiClient: () => client }));
vi.mock('../sync/run-sync', () => ({
  runSync: vi.fn(async () => 'retryLater'),
  runSyncAfterCurrent: vi.fn(async () => 'retryLater'),
}));

function open(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(async () => {
  await progressDatabase.settings.clear();
  await setActiveChildId(CHILD);
  client.POST.mockReset();
  vi.mocked(runSync).mockReset().mockResolvedValue('retryLater');
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(buildCatalog()), { status: 200 })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('which screens are open', () => {
  it.each(['/map', '/island/language', '/rewards', '/lesson/lang-letters-02'])(
    'without an account %s leads to the demo lessons',
    async (path) => {
      await setActiveChildId(LOCAL_CHILD_ID);
      open(path);
      expect(await screen.findByRole('heading', { name: 'Try a lesson' })).toBeInTheDocument();
    },
  );

  it.each(['/map', '/island/language', '/rewards', '/lesson/lang-letters-01', '/try'])(
    'after the pass has ended %s leads to the waiting screen, demo lessons too',
    async (path) => {
      await savePassEnd(CHILD, inDays(-1));
      open(path);
      expect(await screen.findByText('Nunu is waiting for your grown-up')).toBeInTheDocument();
      expect(screen.getByText('Your stars and stickers are safe.')).toBeInTheDocument();
    },
  );
});

describe('WaitingScreen', () => {
  it('continuesWhenAnAdultRenewedFromTheirOwnDevice', async () => {
    vi.mocked(runSync).mockImplementation(async () => {
      await savePassEnd(CHILD, inDays(30));
      return 'synced';
    });
    open('/waiting');
    expect(await screen.findByRole('heading', { name: 'Your world' })).toBeInTheDocument();
  });
});

describe('RenewScreen', () => {
  beforeEach(() =>
    applyServerAccess(
      CHILD,
      {
        endsAt: inDays(-1),
        serverTime: new Date().toISOString(),
        grownUpPinHash: HASH,
        dailyLimitMinutes: 0,
      },
      [],
    ),
  );

  it('opensWithThePinForAtMostAWeek', async () => {
    open('/renew');
    await userEvent.type(await screen.findByLabelText('Grown-up PIN'), PIN);
    expect(screen.queryByRole('radio', { name: '1 month' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));

    expect(await screen.findByRole('heading', { name: 'Your world' })).toBeInTheDocument();
    const endsAt = Date.parse((await getStoredAccess(CHILD))?.endsAt ?? '');
    expect(endsAt).toBeGreaterThan(Date.parse(inDays(6)));
    expect(endsAt).toBeLessThan(Date.parse(inDays(8)));
  });

  it('staysClosedWithAWrongPin', async () => {
    open('/renew');
    await userEvent.type(await screen.findByLabelText('Grown-up PIN'), '000001');
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('That PIN is not right.');
    expect(Date.parse((await getStoredAccess(CHILD))?.endsAt ?? '')).toBeLessThan(Date.now());
  });

  it('pointsToTheAccountWhenNoPinIsSet', async () => {
    await progressDatabase.settings.delete(`access:${CHILD}`);
    open('/renew');
    expect(await screen.findByRole('button', { name: 'Use my account' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Grown-up PIN')).toBeNull();
  });
});

describe('OpenDeviceScreen', () => {
  const linked = {
    childId: 'child-2',
    nickname: 'Mai',
    avatarId: 'fox',
    access: {
      endsAt: inDays(30),
      serverTime: new Date().toISOString(),
      grownUpPinHash: null,
      dailyLimitMinutes: 0,
    },
  };

  it('opensTheChildAndDropsTheCodeFromTheAddress', async () => {
    client.POST.mockResolvedValue({ data: linked, response: new Response(null, { status: 201 }) });
    const router = open('/open#ABCD2345');
    expect(await screen.findByLabelText('Code')).toHaveValue('ABCD2345');
    await waitFor(() => expect(router.state.location.hash).toBe(''));
    expect(client.POST).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Open' }));

    expect(await screen.findByRole('heading', { name: 'Your world' })).toBeInTheDocument();
    expect(client.POST).toHaveBeenCalledWith('/device/link', {
      body: { code: 'ABCD2345', deviceKind: expect.any(String) },
    });
    expect(await getActiveChildId()).toBe('child-2');
    expect(await getLinkedChildId()).toBe('child-2');
  });

  it('removesTheChildThisDeviceWasForBefore', async () => {
    await setLinkedChildId(CHILD);
    await savePassEnd(CHILD, inDays(5));
    client.POST.mockResolvedValue({ data: linked, response: new Response(null, { status: 201 }) });
    open('/open#ABCD2345');
    await userEvent.click(await screen.findByRole('button', { name: 'Open' }));

    await screen.findByRole('heading', { name: 'Your world' });
    expect(runSync).toHaveBeenCalled();
    expect(await getStoredAccess(CHILD)).toBeUndefined();
  });

  it('explainsACodeThatDoesNotWork', async () => {
    client.POST.mockResolvedValue({
      error: { errors: ['invalid_link_code'] },
      response: new Response(null, { status: 400 }),
    });
    open('/open#ABCD2345');
    await userEvent.click(await screen.findByRole('button', { name: 'Open' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This code does not work.');
    expect(await getActiveChildId()).toBe(CHILD);
  });
});

describe('TryScreen', () => {
  it('offersOnlyTheDemoLessons', async () => {
    await setActiveChildId(LOCAL_CHILD_ID);
    open('/try');
    expect(await screen.findAllByRole('listitem')).toHaveLength(2);
  });
});
