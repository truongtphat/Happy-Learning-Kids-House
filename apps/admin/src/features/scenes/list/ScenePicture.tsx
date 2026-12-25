import { ToolIcon } from '@dreamylearn/ui';

import { MediaPicture } from '../../media/MediaPicture';
import type { SceneListItem } from '../scenes-api';

/** Ids of the pictures in the media library by file name: scenes name files, the API loads by id. */
export type PictureIds = ReadonlyMap<string, string>;

type ScenePictureProps = {
  scene: Pick<SceneListItem, 'background'>;
  pictureIds: PictureIds;
  className?: string;
};

export function ScenePicture({ scene: { background }, pictureIds, className }: ScenePictureProps) {
  const mediaId = background ? pictureIds.get(background) : undefined;
  const classes = `aspect-video bg-surface-muted ${className ?? ''}`;
  return background && mediaId ? (
    <MediaPicture mediaId={mediaId} name={background} className={classes} />
  ) : (
    <div className={`grid place-items-center text-ink-soft ${classes}`}>
      <ToolIcon name="image" />
    </div>
  );
}
