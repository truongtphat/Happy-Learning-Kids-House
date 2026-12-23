import { useEffect, useState } from 'react';

import { getMediaFile } from './media-api';

export type MediaFileState =
  { status: 'loading' } | { status: 'ready'; url: string } | { status: 'failed' };

type LoadedFile = { mediaId: string; state: MediaFileState };

/** Loads a stored file as a blob address, and releases it when it is no longer shown. */
export function useMediaFile(mediaId: string | undefined): MediaFileState {
  const [loaded, setLoaded] = useState<LoadedFile>();

  useEffect(() => {
    if (!mediaId) return;
    let active = true;
    let url: string | undefined;
    void getMediaFile(mediaId).then((result) => {
      if (!active) return;
      if (result.ok) url = URL.createObjectURL(result.data);
      setLoaded({ mediaId, state: url ? { status: 'ready', url } : { status: 'failed' } });
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [mediaId]);

  return loaded && loaded.mediaId === mediaId ? loaded.state : { status: 'loading' };
}
