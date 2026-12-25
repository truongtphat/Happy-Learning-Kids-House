import '../../../shared/i18n/i18n';

import { buildSceneDraft } from '@dreamylearn/lesson-schema/testing/scene';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { listMedia } from '../../media/media-api';
import { createScene, getScene, restoreSceneVersion, saveSceneDraft } from '../scenes-api';
import type { HandleActions } from './canvas/FriendHandle';
import { moveFriend } from './logic/scene-ops';
import { SceneEditorScreen } from './SceneEditorScreen';

vi.mock('../scenes-api');
vi.mock('../../media/media-api', () => ({ listMedia: vi.fn() }));
vi.mock('./canvas/SceneFrame', () => ({
  SceneFrame: ({ handles: { change } }: { handles: HandleActions }) => (
    <button onClick={() => change((scene) => moveFriend(scene, 'f1', { x: 5, bottom: 5 }, 'wide'))}>
      Move the bird
    </button>
  ),
}));

const content = buildSceneDraft();
const detail = (change = {}) => ({
  ok: true as const,
  data: {
    id: 's1',
    name: { en: 'My forest', vi: 'Rừng' },
    state: 'draft',
    content,
    draftUpdatedAt: 't0',
    versions: [],
    usedBy: [],
    ...change,
  } as never,
});
const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

async function open() {
  const router = createMemoryRouter(
    [{ path: '/scenes/:sceneId', element: <SceneEditorScreen /> }],
    { initialEntries: ['/scenes/s1'] },
  );
  render(<RouterProvider router={router} />);
  await wait();
  return router;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetAllMocks();
  vi.stubEnv('VITE_KIDS_ORIGIN', 'https://kids.example.test');
  vi.mocked(listMedia).mockResolvedValue({ ok: true, data: [] });
  vi.mocked(getScene).mockResolvedValue(detail());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('SceneEditorScreen', () => {
  it('saves a change by itself, and undoes it', async () => {
    vi.mocked(saveSceneDraft).mockResolvedValue(detail({ state: 'changed', draftUpdatedAt: 't1' }));
    await open();
    expect(screen.getByText('Saved')).toBeInTheDocument();
    press('Move the bird');
    expect(screen.getByText('Saving…')).toBeInTheDocument();
    await wait(1_000);
    const [id, draft] = vi.mocked(saveSceneDraft).mock.calls[0]!;
    expect(id).toBe('s1');
    expect(draft).toMatchObject({ draftUpdatedAt: 't0', name: { en: 'My forest' } });
    expect(draft.content.friends[0]?.place).toMatchObject({ x: 5, bottom: 5 });
    expect(screen.getByText('Changed since publishing')).toBeInTheDocument();

    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });
    await wait(1_000);
    expect(saveSceneDraft).toHaveBeenLastCalledWith('s1', expect.objectContaining({ content }));
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Do again' })).toBeEnabled();
  });

  it('loads the newer one after a change in another window', async () => {
    vi.mocked(saveSceneDraft).mockResolvedValue({
      ok: false,
      errorKey: 'scenes.changedElsewhere',
    });
    await open();
    press('Move the bird');
    await wait(1_000);
    vi.mocked(getScene).mockResolvedValue(
      detail({ name: { en: 'Newer', vi: 'Mới' }, draftUpdatedAt: 't5' }),
    );
    press('Load the newer one');
    await wait();
    expect(screen.getByRole('heading', { name: 'Newer' })).toBeInTheDocument();
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load the newer one' })).toBeNull();
  });

  it('keeps mine as a copy and opens it', async () => {
    vi.mocked(saveSceneDraft)
      .mockResolvedValueOnce({ ok: false, errorKey: 'scenes.changedElsewhere' })
      .mockResolvedValue(detail({ id: 'copy' }));
    vi.mocked(createScene).mockResolvedValue(detail({ id: 'copy', draftUpdatedAt: 'c0' }));
    const router = await open();
    press('Move the bird');
    await wait(1_000);
    press('Keep mine as a copy');
    await wait();
    const [id, draft] = vi.mocked(saveSceneDraft).mock.lastCall!;
    expect(id).toBe('copy');
    expect(draft.draftUpdatedAt).toBe('c0');
    expect(draft.content.friends[0]?.place).toMatchObject({ x: 5 });
    expect(router.state.location.pathname).toBe('/scenes/copy');
  });

  it('uses an earlier version again, and undoes that', async () => {
    const versions = [1, 2].map((version) => ({ version, publishedAt: '2026-12-01T10:00:00Z' }));
    const earlier = buildSceneDraft({ friends: [] });
    vi.mocked(getScene).mockResolvedValue(detail({ state: 'published', versions }));
    vi.mocked(restoreSceneVersion).mockResolvedValue(
      detail({ state: 'changed', versions, content: earlier, draftUpdatedAt: 't1' }),
    );
    vi.mocked(saveSceneDraft).mockResolvedValue(detail({ draftUpdatedAt: 't2', versions }));
    await open();
    press('Use this version again: Version 1');
    await wait();
    expect(restoreSceneVersion).toHaveBeenCalledWith('s1', 1);
    expect(screen.getByText('Changed since publishing')).toBeInTheDocument();
    await wait(5_000);
    expect(saveSceneDraft).not.toHaveBeenCalled();

    press('Undo');
    await wait(1_000);
    expect(saveSceneDraft).toHaveBeenCalledWith(
      's1',
      expect.objectContaining({ content, draftUpdatedAt: 't1' }),
    );
  });

  it('says what is missing', async () => {
    vi.stubEnv('VITE_KIDS_ORIGIN', '');
    await open();
    expect(screen.getByText('The editor needs the address of the kids app.')).toBeInTheDocument();
  });

  it('shows why a scene cannot be opened', async () => {
    vi.mocked(getScene).mockResolvedValue({ ok: false, errorKey: 'scenes.errors.notFound' });
    await open();
    expect(screen.getByRole('alert')).toHaveTextContent('not found');
  });
});
