import { type Cheer, CHEER_KINDS, type SceneDraft } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../../../shared/ui/input-classes';
import { Panel } from '../../../../shared/ui/Panel';
import { LocalizedTextField } from '../../../editor/LocalizedTextField';
import type { SceneName } from '../../scenes-api';
import type { ChangeScene } from '../canvas/FriendHandle';
import { setCheerKind, setCrossing } from '../logic/scene-ops';

const MAX_NAME_LENGTH = 40;

type ScenePanelProps = {
  scene: SceneDraft;
  name: SceneName;
  onName: (name: SceneName) => void;
  change: ChangeScene;
  /** Name of a picture by its file. */
  pictureName: (file: string) => string;
  onChooseCrossing: () => void;
};

/** The name of the scene and what happens after a right answer. */
export function ScenePanel({
  scene,
  name,
  onName,
  change,
  pictureName,
  onChooseCrossing,
}: ScenePanelProps) {
  const { t } = useTranslation();
  const { kind, crossing } = scene.cheer;

  return (
    <>
      <Panel title={t('scenes.name')} className="flex flex-col gap-3">
        <LocalizedTextField
          label={t('scenes.name')}
          value={name}
          maxLength={MAX_NAME_LENGTH}
          readOnly={false}
          onChange={({ en, vi }) => onName({ en, vi: vi ?? '' })}
        />
      </Panel>
      <Panel title={t('scenes.cheer.title')} className="flex flex-col gap-3">
        <select
          aria-label={t('scenes.cheer.title')}
          className={INPUT_CLASSES}
          value={kind}
          onChange={(event) =>
            change((current) => setCheerKind(current, event.target.value as Cheer['kind']))
          }
        >
          {CHEER_KINDS.map((each) => (
            <option key={each} value={each}>
              {t(`scenes.cheer.${each}`)}
            </option>
          ))}
        </select>
        <div role="group" aria-label={t('scenes.cheer.crossing')}>
          <p>{t('scenes.cheer.crossing')}</p>
          <p className="text-ink-soft break-words">
            {crossing ? pictureName(crossing) : t('scenes.moves.none')}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="compact" variant="secondary" onClick={onChooseCrossing}>
              {t('scenes.panel.choosePicture')}
            </Button>
            {crossing ? (
              <Button
                size="compact"
                variant="secondary"
                onClick={() => change((current) => setCrossing(current, undefined))}
              >
                {t('scenes.panel.remove')}
              </Button>
            ) : null}
          </div>
        </div>
      </Panel>
    </>
  );
}
