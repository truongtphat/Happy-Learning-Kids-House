import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Notice } from '../../../shared/ui/Notice';
import { Panel } from '../../../shared/ui/Panel';
import { createPictureLoader } from '../../preview/preview-pictures';
import { SceneFrame } from '../../scenes/editor/canvas/SceneFrame';
import type { ScreenSize } from '../../scenes/editor/canvas/screen-sizes';
import { readSceneContent } from '../../scenes/scene-content';
import type { SceneDetail, SceneName } from '../../scenes/scenes-api';
import type { Proposal } from '../inbox-api';
import { BothNames } from './BothNames';

type SceneContent = { name: SceneName; scene: SceneDetail['content']; copyOf?: string | null };

/** The real kids app with this scene, without handles: nothing can be changed here. */
export function SceneProposal({ proposal }: { proposal: Proposal }) {
  const { t } = useTranslation();
  const [size, setSize] = useState<ScreenSize>('wide');
  const { name, scene, copyOf } = proposal.content as unknown as SceneContent;
  // Kept as long as the proposal is the same, because the frame draws again for a new object.
  const content = useMemo(() => readSceneContent({ content: scene }), [scene]);
  const [loadPictures] = useState(() => createPictureLoader(proposal.pictures));
  const kidsOrigin = import.meta.env.VITE_KIDS_ORIGIN ?? '';

  return (
    <>
      <Panel>
        <BothNames name={name} />
        {copyOf ? <p className="text-ink-soft">{t('inbox.sceneCopy')}</p> : null}
      </Panel>
      {content && kidsOrigin ? (
        <SceneFrame
          kidsOrigin={kidsOrigin}
          scene={content}
          size={size}
          onSize={setSize}
          nameOf={(friend) =>
            t('inbox.friend', {
              number: content.friends.findIndex(({ id }) => id === friend.id) + 1,
            })
          }
          loadPictures={loadPictures}
        />
      ) : (
        <Notice tone="warning">
          {t(content ? 'scenes.needsKidsAddress' : 'inbox.problems.invalid_scene')}
        </Notice>
      )}
    </>
  );
}
