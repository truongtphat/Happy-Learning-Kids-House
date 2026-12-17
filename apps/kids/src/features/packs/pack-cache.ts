export const PACK_CACHE_NAME = 'dl-packs-v1';
export type FetchStrategy = 'cache-first' | 'network-first';

async function openPackCache(): Promise<Cache | null> {
  if (!('caches' in globalThis)) return null; // old browsers and tests without a cache: plain fetch
  try {
    return await caches.open(PACK_CACHE_NAME);
  } catch {
    return null;
  }
}

export async function cachedFetch(url: string, strategy: FetchStrategy): Promise<Response> {
  const cache = await openPackCache();
  if (strategy === 'cache-first' && cache) {
    const hit = await cache.match(url);
    if (hit) return hit;
  }
  try {
    const response = await fetch(url);
    if (response.ok) {
      await cache?.put(url, response.clone());
      return response;
    }
    return (await cache?.match(url)) ?? response;
  } catch (error) {
    const hit = await cache?.match(url);
    if (hit) return hit;
    throw error;
  }
}
