import { buildSceneDraft } from '@dreamylearn/lesson-schema/testing/scene';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listLevels } from '../../lessons/lessons-api';
import { getScene, listScenes, listStaffIslands } from '../scenes-api';
import { buildSceneItem } from './scene-list.fixture';
import { loadSceneOfLesson } from './scene-of-lesson';

vi.mock('../scenes-api');
vi.mock('../../lessons/lessons-api', () => ({ listLevels: vi.fn() }));

const LESSON = { id: 'l1', levelId: 'level-1' };
const scene = buildSceneDraft();
const usedBy = [{ kind: 'lesson', id: 'l1', name: { en: 'Fish', vi: 'Cá' } }];

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listScenes).mockResolvedValue({ ok: true, data: [buildSceneItem('sea')] });
  vi.mocked(listLevels).mockResolvedValue({
    ok: true,
    data: [{ id: 'level-1', islandSlug: 'language' }] as never,
  });
  vi.mocked(listStaffIslands).mockResolvedValue({
    ok: true,
    data: [{ slug: 'language', sceneId: 'forest' }] as never,
  });
  vi.mocked(getScene).mockResolvedValue({ ok: true, data: { content: scene } as never });
});

describe('loadSceneOfLesson', () => {
  it('prefers the scene of the lesson to the one of its island', async () => {
    vi.mocked(listScenes).mockResolvedValue({
      ok: true,
      data: [buildSceneItem('sea', { usedBy })],
    });
    expect(await loadSceneOfLesson(LESSON)).toEqual(scene);
    expect(getScene).toHaveBeenCalledWith('sea');
  });

  it('uses the scene of the island', async () => {
    expect(await loadSceneOfLesson(LESSON)).toEqual(scene);
    expect(getScene).toHaveBeenCalledWith('forest');
  });

  it('leaves the scene out when there is none, or when it cannot be loaded', async () => {
    vi.mocked(getScene).mockResolvedValueOnce({ ok: false, errorKey: 'errors.offline' });
    expect(await loadSceneOfLesson(LESSON)).toBeUndefined();
    vi.mocked(listStaffIslands).mockResolvedValue({ ok: false, errorKey: 'errors.offline' });
    expect(await loadSceneOfLesson(LESSON)).toBeUndefined();
  });
});
