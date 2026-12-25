import { listMedia } from '../media/media-api';
import { mediaFileName } from '../media/media-name';
import type { StaffResult } from '../session/staff-call';
import type { PictureIds } from './list/ScenePicture';
import { listScenes, type SceneListItem } from './scenes-api';

export type LoadedScenes = { scenes: SceneListItem[]; pictureIds: PictureIds };

// Without the media list the scenes are still useful, only without their pictures.
export async function loadScenes(): Promise<StaffResult<LoadedScenes>> {
  const [scenes, media] = await Promise.all([listScenes(), listMedia({ kind: 'image' })]);
  if (!scenes.ok) return scenes;
  const pictures = media.ok ? media.data : [];
  const pictureIds = new Map(pictures.map((asset) => [mediaFileName(asset), asset.id]));
  return { ok: true, data: { scenes: scenes.data, pictureIds } };
}
