import '../../../../shared/i18n/i18n';

import type { SceneDraft } from '@dreamylearn/lesson-schema';
import { buildSceneDraft } from '@dreamylearn/lesson-schema/testing/scene';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { MediaAsset } from '../../../media/media-api';
import type { ChangeScene } from '../canvas/FriendHandle';
import { addFriend, showOnPhones } from '../logic/scene-ops';
import { FriendPanel } from './FriendPanel';
import { OutfitPanel } from './OutfitPanel';
import { PicturePanel } from './PicturePanel';
import { PicturePicker } from './PicturePicker';
import { ScenePanel } from './ScenePanel';

vi.mock('../../../media/MediaPicture', () => ({ MediaPicture: () => null }));

const FIRST = addFriend(buildSceneDraft(), 'fox.webp');

function setup(scene: SceneDraft = FIRST) {
  const gestures: (string | undefined)[] = [];
  const state = { scene };
  const change: ChangeScene = (update, gesture) => {
    gestures.push(gesture);
    state.scene = update(state.scene);
  };
  return { state, change, gestures };
}

const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));
const asset = (file: string, name: string, bytes = 1024) =>
  ({ id: file, r2Key: `media/image/${file}`, name, bytes }) as MediaAsset;

describe('FriendPanel', () => {
  function open(screenName: 'wide' | 'phone' = 'wide', scene = FIRST) {
    const tools = setup(scene);
    const select = vi.fn();
    render(
      <FriendPanel
        scene={scene}
        friend={scene.friends[0]!}
        name="Bird"
        screen={screenName}
        change={tools.change}
        endGesture={vi.fn()}
        select={select}
      />,
    );
    return {
      ...tools,
      select,
      bird: () => tools.state.scene.friends.find(({ id }) => id === 'f1'),
    };
  }

  it('changes size and turn, each slider as one step', () => {
    const { bird, gestures } = open();
    fireEvent.change(screen.getByRole('slider', { name: 'Size (%)' }), { target: { value: '20' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Turn (°)' }), {
      target: { value: '-45' },
    });
    expect(bird()).toMatchObject({ place: { width: 20 }, phonePlace: { width: 21.5 }, turn: -45 });
    expect(gestures).toEqual(['panel size f1', 'panel turn f1']);
  });

  it('waits for a number inside the limits while typing', async () => {
    const { bird } = open();
    const field = screen.getByRole('spinbutton', { name: 'Size (%)' });
    await userEvent.clear(field);
    await userEvent.type(field, '1');
    expect(bird()?.place.width).toBe(8.5);
    await userEvent.type(field, '2');
    expect(bird()?.place.width).toBe(12);
  });

  it('mirrors, moves, orders, hides and removes', async () => {
    const { bird, state, select } = open();
    await press('Mirror');
    await press('Swim');
    await press('Hide on phones');
    expect(bird()).toMatchObject({ flip: true, move: 'swim' });
    expect(bird()).not.toHaveProperty('phonePlace');
    expect(screen.getByRole('button', { name: 'Behind' })).toBeDisabled();
    await press('In front');
    expect(state.scene.friends.map(({ id }) => id)).toEqual(['f2', 'f1']);
    await press('Remove');
    expect(state.scene.friends.map(({ id }) => id)).toEqual(['f2']);
    expect(select).toHaveBeenCalledWith(undefined);
  });

  it('says that a hidden friend has no place on phones', () => {
    open('phone', showOnPhones(FIRST, 'f1', false));
    expect(screen.getByText(/Hidden on phones/)).toBeInTheDocument();
    expect(screen.queryByRole('slider', { name: 'Size (%)' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Show on phones' })).toBeInTheDocument();
  });
});

describe('OutfitPanel', () => {
  it('changes head, scarf and backpack, and names the colors', async () => {
    const { state, change } = setup();
    render(<OutfitPanel outfit={FIRST.outfit} change={change} />);
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Nunu wears' }),
      'Party hat',
    );
    await userEvent.click(screen.getByRole('radio', { name: 'Coral' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Plum' }));
    expect(state.scene.outfit).toEqual({ head: 'party-hat', scarf: 'coral', backpack: 'plum' });
    expect(screen.getByRole('group', { name: 'Scarf: Mustard' })).toBeInTheDocument();
  });
});

describe('ScenePanel', () => {
  it('changes name and celebration, and clears the crossing picture', async () => {
    const { state, change } = setup(
      buildSceneDraft({ cheer: { kind: 'petals', crossing: 'butterfly.webp' } }),
    );
    const onName = vi.fn();
    const onChooseCrossing = vi.fn();
    render(
      <ScenePanel
        scene={state.scene}
        name={{ en: 'Forest', vi: 'Rừng' }}
        onName={onName}
        change={change}
        pictureName={() => 'Butterfly'}
        onChooseCrossing={onChooseCrossing}
      />,
    );
    fireEvent.change(screen.getByLabelText('Name (Vietnamese)'), { target: { value: '' } });
    expect(onName).toHaveBeenCalledWith({ en: 'Forest', vi: '' });
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Celebration' }), 'Stars');
    expect(screen.getByText('Butterfly')).toBeInTheDocument();
    await press('Remove');
    expect(state.scene.cheer).toEqual({ kind: 'stars' });
    await press('Choose a picture');
    expect(onChooseCrossing).toHaveBeenCalled();
  });
});

describe('PicturePanel', () => {
  it('adds up every picture once, removes the background, and stops at six friends', async () => {
    let full = FIRST;
    while (full.friends.length < 6) full = addFriend(full, 'fox.webp');
    const { state, change } = setup(full);
    render(
      <PicturePanel
        scene={full}
        pictures={[
          asset('background.webp', 'Forest', 100 * 1024),
          asset('fox.webp', 'Fox', 20 * 1024),
          asset('unused.webp', 'Other', 50 * 1024),
        ]}
        change={change}
        onChooseBackground={vi.fn()}
        onAddFriend={vi.fn()}
      />,
    );
    expect(screen.getByText('All pictures: 120 of 200 KB')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a friend' })).toBeDisabled();
    expect(screen.getByText('A scene has room for six friends.')).toBeInTheDocument();
    await press('Remove');
    expect(state.scene).not.toHaveProperty('background');
  });
});

describe('PicturePicker', () => {
  it('finds by name and offers only files a scene accepts', async () => {
    const onChoose = vi.fn();
    render(
      <PicturePicker
        title="Add a friend"
        use="friend"
        pictures={[asset('1.webp', 'Red fox'), asset('2.webp', 'Owl'), asset('3.png', 'Old fox')]}
        onUploaded={vi.fn()}
        onChoose={onChoose}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Find a picture' }), 'FOX');
    await press('Red fox');
    expect(onChoose).toHaveBeenCalledWith('1.webp');
    await userEvent.type(screen.getByRole('searchbox', { name: 'Find a picture' }), 'x');
    expect(screen.getByText('No picture found.')).toBeInTheDocument();
  });
});
