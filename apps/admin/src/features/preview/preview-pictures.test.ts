import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { buildSceneDraft } from '@dreamylearn/lesson-schema/testing/scene';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getMediaFile, listMedia, type MediaAsset } from '../media/media-api';
import { createPictureLoader, pictureNames } from './preview-pictures';

vi.mock('../media/media-api', () => ({ getMediaFile: vi.fn(), listMedia: vi.fn() }));

const lesson = buildLessonPack({ activities: [SAMPLE_ACTIVITIES['listen-and-pick']] });
const cat = { id: 'cat-id', kind: 'image', r2Key: 'media/image/cat.png' } as MediaAsset;

describe('preview pictures', () => {
  beforeEach(() => {
    vi.mocked(listMedia)
      .mockReset()
      .mockResolvedValue({ ok: true, data: [cat] });
    vi.mocked(getMediaFile)
      .mockReset()
      .mockResolvedValue({ ok: true, data: new Blob(['cat']) });
  });

  it('finds every picture of a lesson once', () => {
    expect(pictureNames(lesson)).toEqual(['dog.png', 'cat.png', 'fish.png']);
    expect(pictureNames({})).toEqual([]);
    const scene = buildSceneDraft({ cheer: { kind: 'none', crossing: 'butterfly.webp' } });
    expect(pictureNames([lesson, scene])).toEqual(
      expect.arrayContaining(['dog.png', 'background.webp', 'bird.webp', 'butterfly.webp']),
    );
  });

  it('loads only pictures from the library, and each one once', async () => {
    const load = createPictureLoader();
    expect(Object.keys(await load(lesson))).toEqual(['cat.png']);
    expect(Object.keys(await load(lesson))).toEqual(['cat.png']);
    expect(getMediaFile).toHaveBeenCalledExactlyOnceWith('cat-id');
  });

  it('takes a picture that is not in the library from the names it was given', async () => {
    const load = createPictureLoader([{ file: 'cat.png', mediaId: 'waiting-id' }]);
    expect(Object.keys(await load(lesson))).toEqual(['cat.png']);
    expect(getMediaFile).toHaveBeenCalledExactlyOnceWith('waiting-id');
  });

  it('leaves out a picture that fails, and tries it again', async () => {
    vi.mocked(getMediaFile).mockResolvedValueOnce({ ok: false, errorKey: 'errors.offline' });
    const load = createPictureLoader();
    expect(await load(lesson)).toEqual({});
    expect(Object.keys(await load(lesson))).toEqual(['cat.png']);
  });
});
