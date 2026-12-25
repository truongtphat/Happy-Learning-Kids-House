import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { ART_CORNER } from '../art-corner/testing';
import { loadArtCorner, prefetchPictures } from './load-art-corner';

const stored = new Map<string, Response>();

beforeEach(() => {
  stored.clear();
  const cache = {
    match: async (url: string) => stored.get(url)?.clone(),
    put: async (url: string, response: Response) => void stored.set(url, response),
  };
  vi.stubGlobal('caches', { open: async () => cache });
});
afterEach(() => vi.unstubAllGlobals());

const answerWith = (body: string) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(body)),
  );

it('gives the last pictures and crayons when offline', async () => {
  answerWith(JSON.stringify(ART_CORNER));
  await loadArtCorner();
  await prefetchPictures(ART_CORNER.pictures);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));

  expect(await loadArtCorner()).toEqual(ART_CORNER);
  expect([...stored.keys()]).toEqual([
    '/packs/art-corner/art-corner.json',
    '/packs/art-corner/fish-1.webp',
    '/packs/art-corner/dino-1.webp',
  ]);
});

it.each(['<html>', '{"schemaVersion":1}'])('refuses a damaged file: %s', async (body) => {
  answerWith(body);
  await expect(loadArtCorner()).rejects.toThrow();
});

it('fetches nothing ahead with data saver', async () => {
  answerWith('');
  vi.stubGlobal('navigator', { connection: { saveData: true } });
  await prefetchPictures(ART_CORNER.pictures);
  expect(fetch).not.toHaveBeenCalled();
});
