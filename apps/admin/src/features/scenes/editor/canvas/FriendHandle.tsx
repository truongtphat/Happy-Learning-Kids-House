import type { SceneDraft, SceneFriend, ScenePlace } from '@dreamylearn/lesson-schema';
import type { KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { type Covered, type Rect, toPlace, toRect } from '../logic/geometry';
import {
  moveFriend,
  orderFriend,
  removeFriend,
  resizeFriend,
  type Screen,
  turnFriend,
} from '../logic/scene-ops';
import { growth, turnTo } from './handle-math';
import { useDrag } from './use-drag';

/** In pixels on the screen, whatever the scale of the frame. */
const TOUCH_SIZE = 44;
const TURN_HANDLE_DISTANCE = 34;

const ARROWS: Record<string, { x: number; bottom: number }> = {
  ArrowLeft: { x: -1, bottom: 0 },
  ArrowRight: { x: 1, bottom: 0 },
  ArrowUp: { x: 0, bottom: 1 },
  ArrowDown: { x: 0, bottom: -1 },
};
const SIZES: Record<string, number> = { '+': 1, '=': 1, '-': -1 };
const ORDER: Record<string, 'back' | 'forward'> = { '[': 'back', ']': 'forward' };

export type ChangeScene = (change: (scene: SceneDraft) => SceneDraft, gesture?: string) => void;

export type HandleActions = {
  change: ChangeScene;
  endGesture: () => void;
  cancelGesture: () => void;
  select: (id: string | undefined) => void;
};

type FriendHandleProps = HandleActions & {
  friend: SceneFriend;
  place: ScenePlace;
  /** "Bird, friend 1 of 2" */
  label: string;
  isSelected: boolean;
  covered: Covered;
  screen: Screen;
  playArea: Rect;
  scale: number;
};

/** The outline of one friend over the frame. The friend itself is drawn by the kids app below. */
export function FriendHandle({
  friend,
  place,
  label,
  isSelected,
  covered,
  screen,
  playArea,
  scale,
  change,
  endGesture,
  cancelGesture,
  select,
}: FriendHandleProps) {
  const { t } = useTranslation();
  const { id, turn } = friend;
  const rect = toRect(place, playArea);

  const dragOptions = {
    scale,
    onStart() {
      endGesture();
      select(id);
      return { rect, turn };
    },
    onEnd: endGesture,
    onCancel: cancelGesture,
  };
  const move = useDrag({
    ...dragOptions,
    onDrag({ rect: from }, moved) {
      const to = toPlace({ ...from, x: from.x + moved.x, y: from.y + moved.y }, playArea);
      change((scene) => moveFriend(scene, id, to, screen), `move ${id}`);
    },
  });
  const resize = useDrag({
    ...dragOptions,
    onDrag(from, moved) {
      const width = toPlace(from.rect, playArea).width * growth(from.rect, from.turn, moved);
      change((scene) => resizeFriend(scene, id, width, screen), `resize ${id}`);
    },
  });
  const turning = useDrag({
    ...dragOptions,
    onDrag(from, moved) {
      const degrees = turnTo(from.rect, from.turn, TURN_HANDLE_DISTANCE / scale, moved);
      change((scene) => turnFriend(scene, id, degrees), `turn ${id}`);
    },
  });

  function onKeyDown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const arrow = ARROWS[event.key];
    const size = SIZES[event.key];
    const order = ORDER[event.key];
    // Holding a key down is one step to undo.
    if (arrow) {
      const step = event.shiftKey ? 5 : 1;
      const to = { x: place.x + arrow.x * step, bottom: place.bottom + arrow.bottom * step };
      change((scene) => moveFriend(scene, id, to, screen), `key move ${id}`);
    } else if (size) {
      change((scene) => resizeFriend(scene, id, place.width + size, screen), `key size ${id}`);
    } else if (order) change((scene) => orderFriend(scene, id, order));
    else if (event.key === 'Delete') change((scene) => removeFriend(scene, id));
    else if (event.key === 'Escape') select(undefined);
    else return;
    event.preventDefault();
  }

  const size = rect.width * scale;
  const extraTouch = Math.max(0, (TOUCH_SIZE - size) / 2);
  const outline = isSelected ? 'outline-3 outline-primary' : 'outline-2 outline-primary/60';

  return (
    <div
      className="absolute"
      style={{
        left: rect.x * scale,
        top: rect.y * scale,
        width: size,
        height: size,
        transform: `rotate(${turn}deg)`,
        zIndex: isSelected ? 1 : undefined,
      }}
    >
      <button
        type="button"
        data-friend-handle={id}
        aria-pressed={isSelected}
        aria-label={covered === 'no' ? label : `${label}. ${t('scenes.partlyBehindCard')}`}
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown + - [ ] Delete Escape"
        className={`absolute cursor-move touch-none rounded-md ${outline} ${covered === 'no' ? '' : 'outline-dashed'}`}
        style={{ inset: -extraTouch }}
        {...move}
        onFocus={() => select(id)}
        onClick={() => select(id)}
        onKeyDown={onKeyDown}
        onKeyUp={endGesture}
        onBlur={endGesture}
      />
      {isSelected ? (
        <>
          <Knob
            name="resize"
            className="cursor-nesw-resize rounded-sm"
            style={{ left: '100%', top: 0 }}
            {...resize}
          />
          <Knob
            name="turn"
            className="cursor-grab rounded-full"
            style={{ left: '50%', top: -TURN_HANDLE_DISTANCE }}
            {...turning}
          />
        </>
      ) : null}
    </div>
  );
}

type KnobProps = ReturnType<typeof useDrag> & {
  name: string;
  className: string;
  style: { left: string; top: number };
};

/** For the pointer only: keys and the settings beside the scene do the same. */
function Knob({ name, className, style, ...handlers }: KnobProps) {
  return (
    <span
      aria-hidden="true"
      data-knob={name}
      className="absolute grid size-11 -translate-1/2 touch-none place-items-center"
      style={style}
      {...handlers}
    >
      <span className={`size-3 border-2 border-primary bg-card ${className}`} />
    </span>
  );
}
