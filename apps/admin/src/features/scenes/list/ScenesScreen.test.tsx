import '../../../shared/i18n/i18n';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listMedia } from '../../media/media-api';
import { useSession } from '../../session/session';
import {
  archiveScene,
  createScene,
  listScenes,
  type SceneListItem,
  unarchiveScene,
} from '../scenes-api';
import { ScenesScreen } from './ScenesScreen';

vi.mock('../../session/session', () => ({ useSession: vi.fn() }));
vi.mock('../../media/media-api', () => ({ listMedia: vi.fn() }));
vi.mock('../../media/MediaPicture', () => ({
  MediaPicture: ({ mediaId }: { mediaId: string }) => <span data-media={mediaId} />,
}));
vi.mock('../scenes-api');

function scene(slug: string, change: Partial<SceneListItem> = {}): SceneListItem {
  return {
    id: slug,
    slug,
    name: { en: slug, vi: slug },
    state: 'published',
    publishedVersion: 1,
    background: `${slug}.webp`,
    head: 'none',
    usedBy: [],
    ...change,
  };
}

const LANGUAGE_ISLAND = { kind: 'island', id: 'i1', name: { en: 'Language', vi: 'Ngôn ngữ' } };
const SCENES = [
  scene('cave', { state: 'draft', background: null }),
  scene('sea', { state: 'changed' }),
  scene('forest', { usedBy: [LANGUAGE_ISLAND] }),
  scene('old', { state: 'archived' }),
];

const card = (name: string) => within(screen.getByRole('listitem', { name }));
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

function open() {
  render(
    <MemoryRouter initialEntries={['/scenes']}>
      <Routes>
        <Route path="/scenes" element={<ScenesScreen />} />
        <Route path="/scenes/:sceneId" element={<p>The editor</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'admin' } as never);
  vi.mocked(listScenes).mockResolvedValue({ ok: true, data: SCENES });
  vi.mocked(listMedia).mockResolvedValue({
    ok: true,
    data: [{ id: 'media-forest', r2Key: 'media/image/forest.webp' }] as never,
  });
});

describe('ScenesScreen', () => {
  it('is only for admins', () => {
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'author' } as never);
    open();
    expect(screen.getByText('Only admins manage scenes.')).toBeInTheDocument();
    expect(listScenes).not.toHaveBeenCalled();
  });

  it('shows state, use and picture, and keeps archived scenes apart', async () => {
    open();
    expect(await screen.findAllByRole('listitem')).toHaveLength(3);
    expect(card('cave').getByText('Draft')).toBeInTheDocument();
    expect(card('cave').getByText('Not used yet')).toBeInTheDocument();
    expect(card('sea').getByText('Changed since publishing')).toBeInTheDocument();
    expect(card('forest').getByText('Used on: Language')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-media="media-forest"]')).toHaveLength(1);

    vi.mocked(unarchiveScene).mockResolvedValue({ ok: true, data: {} as never });
    await press('Archived 1');
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    await userEvent.click(card('old').getByRole('button', { name: 'Bring back' }));
    expect(unarchiveScene).toHaveBeenCalledWith('old');
    expect(listScenes).toHaveBeenCalledTimes(2);
  });

  it('makes a scene from a template and opens the editor', async () => {
    vi.mocked(createScene).mockResolvedValue({ ok: true, data: { id: 'new' } as never });
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'New scene' }));
    const dialog = within(screen.getByRole('dialog', { name: 'New scene' }));
    const templates = within(dialog.getByRole('group', { name: 'From a template' }));
    expect(
      templates.getAllByRole('radio').map((radio) => radio.closest('label')!.textContent),
    ).toEqual(['forest', 'sea']);
    expect(dialog.queryByRole('radio', { name: 'old' })).toBeNull();
    expect(dialog.getByRole('radio', { name: 'Blank' })).toBeChecked();
    expect(dialog.getByRole('button', { name: 'Create' })).toBeDisabled();

    const [english, vietnamese] = dialog.getAllByRole('textbox');
    await userEvent.type(english!, 'My forest');
    await userEvent.type(vietnamese!, 'Rừng');
    await userEvent.click(templates.getByRole('radio', { name: 'forest' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Create' }));

    expect(createScene).toHaveBeenCalledWith({ en: 'My forest', vi: 'Rừng' }, 'forest');
    expect(await screen.findByText('The editor')).toBeInTheDocument();
  });

  it('copies the scene of the card, and keeps the names after a failure', async () => {
    vi.mocked(createScene).mockResolvedValue({ ok: false, errorKey: 'errors.offline' });
    open();
    await screen.findAllByRole('listitem');
    await userEvent.click(card('cave').getByRole('button', { name: 'Copy' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByRole('radio', { name: 'cave' })).toBeChecked();

    const [english, vietnamese] = dialog.getAllByRole('textbox');
    await userEvent.type(english!, 'Cave 2');
    await userEvent.type(vietnamese!, 'Hang 2');
    await userEvent.click(dialog.getByRole('button', { name: 'Create' }));

    expect(createScene).toHaveBeenCalledWith({ en: 'Cave 2', vi: 'Hang 2' }, 'cave');
    expect(await dialog.findByRole('alert')).toHaveTextContent('No connection');
    expect(english).toHaveValue('Cave 2');
  });

  it('asks once before archiving, and says where a scene is used', async () => {
    vi.mocked(archiveScene).mockResolvedValue({ ok: false, errorKey: 'scenes.inUse' });
    open();
    await screen.findAllByRole('listitem');
    await userEvent.click(card('forest').getByRole('button', { name: 'Archive' }));
    const used = within(screen.getByRole('dialog', { name: 'Archive: forest' }));
    expect(used.getByText('Used on: Language')).toBeInTheDocument();
    expect(used.getByRole('button', { name: 'Archive' })).toBeDisabled();
    await userEvent.click(used.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(card('sea').getByRole('button', { name: 'Archive' }));
    expect(archiveScene).not.toHaveBeenCalled();
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Archive' }),
    );
    expect(archiveScene).toHaveBeenCalledWith('sea');
    expect(await screen.findByRole('alert')).toHaveTextContent('This scene is in use');
    expect(listScenes).toHaveBeenCalledTimes(2);
  });

  it('shows an empty list and a failure', async () => {
    vi.mocked(listScenes).mockResolvedValueOnce({ ok: true, data: [] });
    open();
    expect(await screen.findByText('No scenes here yet.')).toBeInTheDocument();
    vi.mocked(listScenes).mockResolvedValueOnce({ ok: false, errorKey: 'errors.offline' });
    open();
    expect(await screen.findByRole('alert')).toHaveTextContent('No connection');
  });
});
