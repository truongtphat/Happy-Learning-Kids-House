import { buildScene, buildSceneDraft } from '@dreamylearn/lesson-schema/testing/scene';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLayoutEffect, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { HandleLayer } from './HandleLayer';

const bird = buildScene().friends[0]!;
const FIRST = buildSceneDraft({
  friends: [bird, { ...bird, id: 'f2', image: 'fox.webp', place: { x: 5, bottom: 5, width: 10 } }],
});
const LAYOUT = {
  playArea: { x: 0, y: 0, width: 1000, height: 600 },
  card: { x: 390, y: 0, width: 540, height: 580 },
  nunu: { x: 90, y: 200, width: 220, height: 330 },
};
const latest = { scene: FIRST };
const endGesture = vi.fn();

function Editor() {
  const [scene, setScene] = useState(FIRST);
  const [selectedId, select] = useState<string>();
  useLayoutEffect(() => {
    latest.scene = scene;
  });
  return (
    <HandleLayer
      scene={scene}
      layout={LAYOUT}
      scale={0.5}
      selectedId={selectedId}
      nameOf={({ image }) => (image === 'bird.webp' ? 'Bird' : 'Fox')}
      change={(change) => setScene(change)}
      endGesture={endGesture}
      cancelGesture={vi.fn()}
      select={select}
    />
  );
}

const birdHandle = () => screen.getByRole('button', { name: /^Bird, friend/ });
const birdPlace = () => latest.scene.friends.find(({ id }) => id === 'f1')?.place;

describe('FriendHandle', () => {
  it('has a name, a place over the friend, and is reached with Tab in order', async () => {
    render(<Editor />);
    expect(birdHandle()).toHaveAccessibleName('Bird, friend 1 of 2');
    expect(birdHandle().parentElement).toHaveStyle({ left: '145px', width: '42.5px' });
    await userEvent.tab();
    expect(birdHandle()).toHaveFocus();
    expect(birdHandle()).toHaveAttribute('aria-pressed', 'true');
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Fox, friend 2 of 2' })).toHaveFocus();
  });

  it('moves and changes size with the keyboard, and says so', async () => {
    render(<Editor />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowLeft}{ArrowUp}');
    expect(birdPlace()).toMatchObject({ x: 28, bottom: 14.7 });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Bird: 28% from the left, 14.7% from the ground',
    );
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    expect(birdPlace()).toMatchObject({ x: 23 });
    await userEvent.keyboard('+');
    expect(birdPlace()).toMatchObject({ width: 9.5 });
    expect(screen.getByRole('status')).toHaveTextContent('Bird: size 9.5%');
    expect(endGesture).toHaveBeenCalled();
  });

  it('changes the order, lets go and removes', async () => {
    render(<Editor />);
    await userEvent.tab();
    await userEvent.keyboard(']');
    expect(latest.scene.friends.map(({ id }) => id)).toEqual(['f2', 'f1']);
    expect(birdHandle()).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(birdHandle()).toHaveAttribute('aria-pressed', 'false');
    await userEvent.keyboard('{Delete}');
    expect(latest.scene.friends.map(({ id }) => id)).toEqual(['f2']);
    expect(screen.getByRole('status')).toHaveTextContent('Bird removed');
    expect(screen.getByRole('group', { name: 'Friends in the scene' })).toHaveFocus();
  });

  it('marks a friend behind the card with more than a color', async () => {
    render(<Editor />);
    await userEvent.tab();
    for (let step = 0; step < 2; step += 1)
      await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    expect(birdHandle()).toHaveAccessibleName(
      'Bird, friend 1 of 2. Partly behind the question card',
    );
    expect(birdHandle()).toHaveClass('outline-dashed');
  });

  it('follows the pointer', () => {
    render(<Editor />);
    fireEvent.pointerDown(birdHandle(), { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(birdHandle(), { pointerId: 1, clientX: -40, clientY: 10 });
    expect(birdPlace()).toEqual({ x: 19, bottom: 13.7, width: 8.5 });
  });
});
