import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';

import type { SceneListItem } from '../scenes-api';
import { type PictureIds, ScenePicture } from './ScenePicture';

type SceneRadioProps = {
  scene: SceneListItem;
  pictureIds: PictureIds;
  checked: boolean;
  onChoose: () => void;
};

/** One scene to choose, with its picture. */
export function SceneRadio({ scene, pictureIds, checked, onChoose }: SceneRadioProps) {
  const language = useLanguage();
  return (
    <label className="flex cursor-pointer flex-col gap-2 rounded-xl border border-border p-2 has-checked:outline-3 has-checked:outline-primary">
      <ScenePicture scene={scene} pictureIds={pictureIds} className="rounded-lg" />
      <span className="flex items-center gap-3 break-words">
        <input
          type="radio"
          name="scene"
          className="size-5 shrink-0 accent-primary"
          checked={checked}
          onChange={onChoose}
        />
        {localize(scene.name, language)}
      </span>
    </label>
  );
}
