import { getMediaFile, listMedia } from '../media/media-api';
import { mediaFileName } from '../media/media-name';

/** A lesson names its pictures in `image`; a scene also in the other two. */
const PICTURE_KEYS = ['image', 'background', 'crossing'];

export type PreviewPictures = Record<string, Blob>;
export type KnownPicture = { file: string; mediaId: string };
export type LoadPictures = (content: unknown) => Promise<PreviewPictures>;

/** File names of every picture used anywhere in the lesson or scene. */
export function pictureNames(content: unknown): string[] {
  const names = new Set<string>();
  JSON.stringify(content, (key, value: unknown) => {
    if (PICTURE_KEYS.includes(key) && typeof value === 'string') names.add(value);
    return value;
  });
  return [...names];
}

/**
 * The kids app cannot load stored pictures itself: they need a staff sign-in. Each one is loaded
 * once per editor. A picture that is missing or fails is left out, and tried again next time.
 * `known`: pictures that are not in the library yet, because they wait for a decision.
 */
export function createPictureLoader(known: readonly KnownPicture[] = []): LoadPictures {
  const files = new Map<string, Blob>();

  return async (content) => {
    const names = pictureNames(content);
    const missing = names.filter((name) => !files.has(name));
    const idOf = new Map(known.map(({ file, mediaId }) => [file, mediaId]));
    if (missing.some((name) => !idOf.has(name))) {
      const listed = await listMedia({ kind: 'image' });
      const assets = listed.ok ? listed.data : [];
      for (const asset of assets) {
        const name = mediaFileName(asset);
        if (!idOf.has(name)) idOf.set(name, asset.id);
      }
    }
    await Promise.all(
      missing.map(async (name) => {
        const id = idOf.get(name);
        const file = id ? await getMediaFile(id) : undefined;
        if (file?.ok) files.set(name, file.data);
      }),
    );
    return Object.fromEntries(
      names.flatMap((name) => {
        const file = files.get(name);
        return file ? [[name, file]] : [];
      }),
    );
  };
}
