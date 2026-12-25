import '../../../shared/i18n/i18n';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listMedia } from '../../media/media-api';
import { chooseLessonScene, listScenes } from '../scenes-api';
import { LessonScene } from './LessonScene';
import { buildSceneItem } from './scene-list.fixture';

vi.mock('../scenes-api');
vi.mock('../../media/media-api', () => ({ listMedia: vi.fn() }));

const usedByLesson = [{ kind: 'lesson', id: 'l1', name: { en: 'Fish', vi: 'Cá' } }];
const forest = buildSceneItem('forest');
const sea = buildSceneItem('sea');
const dialog = () => within(screen.getByRole('dialog'));

async function choose(name: string) {
  render(<LessonScene lessonId="l1" />);
  await userEvent.click(await screen.findByRole('button', { name: 'Choose a scene' }));
  await userEvent.click(dialog().getByRole('radio', { name }));
  await userEvent.click(dialog().getByRole('button', { name: 'Choose a scene' }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listMedia).mockResolvedValue({ ok: false, errorKey: 'errors.generic' });
  vi.mocked(chooseLessonScene).mockResolvedValue({ ok: true, data: {} });
});

describe('LessonScene', () => {
  it('chooses an own scene', async () => {
    vi.mocked(listScenes)
      .mockResolvedValueOnce({ ok: true, data: [forest, sea] })
      .mockResolvedValue({ ok: true, data: [forest, { ...sea, usedBy: usedByLesson }] });
    await choose('sea');
    expect(chooseLessonScene).toHaveBeenCalledWith('l1', 'sea');
    expect(await screen.findByText('sea')).toBeInTheDocument();
    expect(screen.queryByText('Same as the island')).toBeNull();
  });

  it('goes back to the scene of the island', async () => {
    vi.mocked(listScenes).mockResolvedValue({
      ok: true,
      data: [forest, { ...sea, usedBy: usedByLesson }],
    });
    await choose('Same as the island');
    expect(chooseLessonScene).toHaveBeenCalledWith('l1', null);
  });

  it('keeps the old choice on the screen after a failure', async () => {
    vi.mocked(listScenes).mockResolvedValue({ ok: true, data: [forest, sea] });
    vi.mocked(chooseLessonScene).mockResolvedValue({
      ok: false,
      errorKey: 'scenes.errors.notPublished',
    });
    await choose('sea');
    expect(await dialog().findByRole('alert')).toHaveTextContent('Publish this scene first.');
    await userEvent.click(dialog().getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Same as the island')).toBeInTheDocument();
  });
});
