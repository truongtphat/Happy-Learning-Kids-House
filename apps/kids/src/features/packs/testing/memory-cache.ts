export function installMemoryCaches(): Map<string, Response> {
  const store = new Map<string, Response>();
  const cache = {
    match: async (url: string) => store.get(url)?.clone(),
    put: async (url: string, response: Response) => void store.set(url, response),
  };
  Object.defineProperty(globalThis, 'caches', {
    value: { open: async () => cache },
    configurable: true,
  });
  return store;
}

export function removeMemoryCaches(): void {
  Reflect.deleteProperty(globalThis, 'caches');
}
