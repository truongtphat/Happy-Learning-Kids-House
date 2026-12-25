import { FRIEND_MOVES, type SceneDraft, type SceneFriend } from '@dreamylearn/lesson-schema';
import { Button, Icon, ToolIcon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { FilterButtons } from '../../../../shared/ui/FilterButtons';
import { Panel } from '../../../../shared/ui/Panel';
import type { HandleActions } from '../canvas/FriendHandle';
import {
  MAX_WIDTH,
  MIN_WIDTH,
  mirrorFriend,
  orderFriend,
  placeOn,
  removeFriend,
  resizeFriend,
  type Screen,
  setMovement,
  showOnPhones,
  turnFriend,
} from '../logic/scene-ops';
import { NumberControl } from './NumberControl';

type FriendPanelProps = Pick<HandleActions, 'change' | 'endGesture' | 'select'> & {
  scene: SceneDraft;
  friend: SceneFriend;
  name: string;
  /** Size and place belong to the screen that is shown. */
  screen: Screen;
};

/** Everything about the chosen friend, also without dragging. */
export function FriendPanel({
  scene,
  friend,
  name,
  screen,
  change,
  endGesture,
  select,
}: FriendPanelProps) {
  const { t } = useTranslation();
  const { id } = friend;
  const place = placeOn(friend, screen);
  const index = scene.friends.indexOf(friend);

  return (
    <Panel title={name} className="flex flex-col gap-3">
      <Button
        size="compact"
        variant="ghost"
        icon={<Icon name="back" size={20} />}
        className="self-start"
        onClick={() => select(undefined)}
      >
        {t('scenes.panel.back')}
      </Button>
      {place ? (
        <NumberControl
          label={t('scenes.panel.percent', { label: t('scenes.friend.size') })}
          value={place.width}
          min={MIN_WIDTH}
          max={MAX_WIDTH}
          onChange={(width) =>
            change((current) => resizeFriend(current, id, width, screen), `panel size ${id}`)
          }
          onEnd={endGesture}
        />
      ) : (
        <p>{t('scenes.panel.hiddenHere')}</p>
      )}
      <NumberControl
        label={t('scenes.panel.degrees', { label: t('scenes.friend.turn') })}
        value={friend.turn}
        min={-180}
        max={180}
        onChange={(turn) => change((current) => turnFriend(current, id, turn), `panel turn ${id}`)}
        onEnd={endGesture}
      />
      <div>
        <p className="mb-1">{t('scenes.friend.movement')}</p>
        <FilterButtons
          label={t('scenes.friend.movement')}
          value={friend.move}
          onChange={(move) => change((current) => setMovement(current, id, move))}
          options={FRIEND_MOVES.map((move) => ({ value: move, label: t(`scenes.moves.${move}`) }))}
        />
      </div>
      <div role="group" aria-label={t('scenes.panel.order')} className="flex flex-wrap gap-2">
        <Button
          size="compact"
          variant="secondary"
          icon={<ToolIcon name="up" size={20} />}
          disabled={index === scene.friends.length - 1}
          onClick={() => change((current) => orderFriend(current, id, 'forward'))}
        >
          {t('scenes.friend.inFront')}
        </Button>
        <Button
          size="compact"
          variant="secondary"
          icon={<ToolIcon name="down" size={20} />}
          disabled={index === 0}
          onClick={() => change((current) => orderFriend(current, id, 'back'))}
        >
          {t('scenes.friend.behind')}
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="compact"
          variant="secondary"
          aria-pressed={friend.flip}
          onClick={() => change((current) => mirrorFriend(current, id))}
        >
          {t('scenes.friend.mirror')}
        </Button>
        <Button
          size="compact"
          variant="secondary"
          onClick={() => change((current) => showOnPhones(current, id, !friend.phonePlace))}
        >
          {t(friend.phonePlace ? 'scenes.friend.hideOnPhones' : 'scenes.friend.showOnPhones')}
        </Button>
        <Button
          size="compact"
          variant="secondary"
          icon={<ToolIcon name="close" size={20} />}
          onClick={() => {
            select(undefined);
            change((current) => removeFriend(current, id));
          }}
        >
          {t('scenes.panel.remove')}
        </Button>
      </div>
    </Panel>
  );
}
