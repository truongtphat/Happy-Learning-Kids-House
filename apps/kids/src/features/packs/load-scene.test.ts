import { buildScene } from '@dreamylearn/lesson-schema/testing/scene';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { loadScene, prefetchScene } from './load-scene';
import { installMemoryCaches, removeMemoryCaches } from './testing/memory-cache';

const FOREST = { sceneId: 'forest', version: 3 };
const FOLDER = '/packs/scenes/forest/v3';

function stubFetch(respond: (url: string) => Response) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => respond(url)),
  );
}

const goOffline = () =>
  stubFetch(() => {
    throw new TypeError('offline');
  });

beforeEach(() => {
  installMemoryCaches();
});

afterEach(() => {
  vi.unstubAllGlobals();
  removeMemoryCaches();
});

describe('loadScene', () => {
  it('works offline after the first time', async () => {
    stubFetch(() => Response.json(buildScene()));
    expect(await loadScene(FOREST)).toEqual(buildScene());
    expect(fetch).toHaveBeenCalledWith(`${FOLDER}/scene.json`);
    goOffline();
    expect(await loadScene(FOREST)).toEqual(buildScene());
  });

  it.each([
    ['is missing', () => new Response('', { status: 404 })],
    ['is not JSON', () => new Response('<html>')],
    ['breaks the format', () => Response.json({ ...buildScene(), background: '../x.webp' })],
    ['is another scene', () => Response.json(buildScene({ sceneId: 'farm' }))],
  ])('gives undefined when the file %s', async (_problem, respond) => {
    stubFetch(respond);
    expect(await loadScene(FOREST)).toBeUndefined();
  });

  it('gives undefined offline when it was never loaded', async () => {
    goOffline();
    expect(await loadScene(FOREST)).toBeUndefined();
  });
});

describe('prefetchScene', () => {
  it('saves every picture, and one missing picture stops nothing', async () => {
    const store = installMemoryCaches();
    stubFetch((url) => {
      if (url.endsWith('scene.json')) return Response.json(buildScene());
      return new Response('', { status: url.endsWith('background.webp') ? 404 : 200 });
    });
    await expect(prefetchScene(FOREST)).resolves.toBeUndefined();
    expect([...store.keys()]).toEqual([`${FOLDER}/scene.json`, `${FOLDER}/bird.webp`]);
  });
});
