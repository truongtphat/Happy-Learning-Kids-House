import { useEffect, useState } from 'react';

import type { Pictures } from './read-pictures';

type PictureUrls = { pictures: Pictures; urls: Record<string, string> };

/** Gives each picture an address, and releases the addresses when the pictures change. */
export function usePictureUrls(pictures: Pictures): Readonly<Record<string, string>> | undefined {
  const [current, setCurrent] = useState<PictureUrls>();

  useEffect(() => {
    const urls = Object.fromEntries(
      Object.entries(pictures).map(([file, blob]) => [file, URL.createObjectURL(blob)]),
    );
    // eslint-disable-next-line react-hooks/set-state-in-effect -- addresses must be made and released in pairs
    setCurrent({ pictures, urls });
    return () => Object.values(urls).forEach((url) => URL.revokeObjectURL(url));
  }, [pictures]);

  return current?.pictures === pictures ? current.urls : undefined;
}
