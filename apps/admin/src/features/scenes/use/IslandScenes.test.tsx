import '../../../shared/i18n/i18n';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { chooseIslandScene, listStaffIslands, type StaffIsland } from '../scenes-api';
import { IslandScenes } from './IslandScenes';
import { buildSceneItem } from './scene-list.fixture';

vi.mock('../scenes-api');

const island = (id: string, sceneId: string | null, status = 'live'): StaffIsland => ({
  id,
  slug: id,
  name: { en: id, vi: id },
  status,
  sceneId,
});
const SCENES = [
  buildSceneItem('forest'),
  buildSceneItem('sea', { state: 'changed' }),
  buildSceneItem('cave', { state: 'draft', publishedVersion: null }),
  buildSceneItem('old', { state: 'archived' }),
];
const onChanged = vi.fn();
const row = (name: string) => within(screen.getByRole('listitem', { name }));
const dialog = () => within(screen.getByRole('dialog'));

async function openPicker(name: string) {
  render(<IslandScenes scenes={SCENES} pictureIds={new Map()} onChanged={onChanged} />);
  await userEvent.click(await screen.findByRole('button', { name: `Choose a scene: ${name}` }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listStaffIslands).mockResolvedValue({
    ok: true,
    data: [island('language', 'forest'), island('music', null, 'coming_soon')],
  });
});

describe('IslandScenes', () => {
  it('chooses a published scene, also for an island that is not open yet', async () => {
    vi.mocked(chooseIslandScene).mockResolvedValue({ ok: true, data: {} });
    await openPicker('music');
    expect(row('language').getByText('forest')).toBeInTheDocument();
    expect(row('music').getByText('No scene')).toBeInTheDocument();
    expect(
      dialog()
        .getAllByRole('radio')
        .map((radio) => radio.closest('label')!.textContent),
    ).toEqual(['No scene', 'forest', 'sea']);
    const choose = dialog().getByRole('button', { name: 'Choose a scene' });
    expect(choose).toBeDisabled();

    await userEvent.click(dialog().getByRole('radio', { name: 'sea' }));
    await userEvent.click(choose);
    expect(chooseIslandScene).toHaveBeenCalledWith('music', 'sea');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(listStaffIslands).toHaveBeenCalledTimes(2);
    expect(onChanged).toHaveBeenCalledOnce();
  });

  it('takes the scene away', async () => {
    vi.mocked(chooseIslandScene).mockResolvedValue({ ok: true, data: {} });
    await openPicker('language');
    await userEvent.click(dialog().getByRole('radio', { name: 'No scene' }));
    await userEvent.click(dialog().getByRole('button', { name: 'Choose a scene' }));
    expect(chooseIslandScene).toHaveBeenCalledWith('language', null);
  });

  it('keeps the old choice on the screen after a failure', async () => {
    vi.mocked(chooseIslandScene).mockResolvedValue({ ok: false, errorKey: 'errors.offline' });
    await openPicker('language');
    await userEvent.click(dialog().getByRole('radio', { name: 'sea' }));
    await userEvent.click(dialog().getByRole('button', { name: 'Choose a scene' }));
    expect(await dialog().findByRole('alert')).toHaveTextContent('No connection');
    expect(row('language').getByText('forest')).toBeInTheDocument();
    expect(onChanged).not.toHaveBeenCalled();
  });
});
