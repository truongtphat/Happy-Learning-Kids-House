import { getMediaFile, listMedia } from '../media/media-api';
import { mediaFileName } from '../media/media-name';

/** A lesson names its pictures in `image`; a scene also in the other two. */
const PICTURE_KEYS = ['image', 'background', 'crossing'];

export type PreviewPictures = Record<string, Blob>;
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
 */
export function createPictureLoader(): LoadPictures {
  const files = new Map<string, Blob>();

  return async (content) => {
    const names = pictureNames(content);
    const missing = names.filter((name) => !files.has(name));
    const listed = missing.length > 0 ? await listMedia({ kind: 'image' }) : undefined;
    const assets = listed?.ok ? listed.data : [];
    await Promise.all(
      missing.map(async (name) => {
        const asset = assets.find((candidate) => mediaFileName(candidate) === name);
        const file = asset ? await getMediaFile(asset.id) : undefined;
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
