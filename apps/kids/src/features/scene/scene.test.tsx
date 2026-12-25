import { CHEER_KINDS, MAX_FRIENDS } from '@dreamylearn/lesson-schema';
import { buildScene } from '@dreamylearn/lesson-schema/testing/scene';
import { act, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SceneCheer } from './SceneCheer';
import { SceneFriends } from './SceneFriends';
import { CELEBRATION_MS, useCelebration } from './use-celebration';

const pictureUrl = (file: string) => `/scene/${file}`;
const [bird] = buildScene().friends;

describe('SceneFriends', () => {
  it('places a friend from the data, on wide screens and on phones', () => {
    const { container } = render(
      <SceneFriends friends={[bird!]} pictureUrl={pictureUrl} celebrating={false} />,
    );
    const { style, className } = container.querySelector<HTMLElement>('[data-friend="f1"]')!;
    expect(style.getPropertyValue('--wide-x')).toBe('29%');
    expect(style.getPropertyValue('--wide-bottom')).toBe('13.7%');
    expect(style.getPropertyValue('--phone-width')).toBe('21.5%');
    expect(className).not.toContain('wide-only');
    expect(container.querySelector('img')).toHaveAttribute('src', '/scene/bird.webp');
  });

  it('hides a friend without a phone place on phones', () => {
    const { container } = render(
      <SceneFriends
        friends={[{ ...bird!, phonePlace: undefined }]}
        pictureUrl={pictureUrl}
        celebrating={false}
      />,
    );
    expect(container.querySelector('[data-friend]')).toHaveClass('scene-friend-wide-only');
  });

  it('moves only while celebrating', () => {
    const friends = (celebrating: boolean) => (
      <SceneFriends friends={[bird!]} pictureUrl={pictureUrl} celebrating={celebrating} />
    );
    const { container, rerender } = render(friends(false));
    expect(container.innerHTML).not.toContain('animate-friend');
    rerender(friends(true));
    expect(container.innerHTML).toContain('animate-friend-hop');
  });
});

describe('SceneCheer', () => {
  it.each([
    ['petals', undefined, 22],
    ['bubbles', 'fish.webp', 24],
    ['stars', 'rocket.webp', 24],
    ['leaves', undefined, 22],
    ['none', undefined, 0],
  ] as const)('%s has its parts', (kind, crossing, parts) => {
    const { container } = render(<SceneCheer cheer={{ kind, crossing }} pictureUrl={pictureUrl} />);
    expect(container.firstElementChild!.children).toHaveLength(parts);
  });

  it.each(CHEER_KINDS)('%s leaves parts out when many friends move', (kind) => {
    const { container } = render(
      <SceneCheer
        cheer={{ kind, crossing: 'fish.webp' }}
        pictureUrl={pictureUrl}
        movingFriends={MAX_FRIENDS}
      />,
    );
    const parts = container.firstElementChild!.children.length;
    expect(parts + MAX_FRIENDS).toBeLessThanOrEqual(30);
    if (kind !== 'none') expect(parts).toBe(24);
  });

  it('is silent for screen readers and gone with reduced motion', () => {
    const { container } = render(
      <SceneCheer cheer={{ kind: 'bubbles', crossing: 'fish.webp' }} pictureUrl={pictureUrl} />,
    );
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.firstElementChild).toHaveClass('motion-reduce:hidden');
  });
});

describe('useCelebration', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const renderCelebration = () =>
    renderHook(({ isCorrect, id }) => useCelebration(isCorrect, id), {
      initialProps: { isCorrect: false, id: 'a1' },
    });

  it('starts with a right answer and ends by itself', () => {
    const { result, rerender } = renderCelebration();
    expect(result.current).toBe(false);
    rerender({ isCorrect: true, id: 'a1' });
    act(() => vi.advanceTimersToNextFrame());
    expect(result.current).toBe(true);
    act(() => vi.advanceTimersByTime(CELEBRATION_MS));
    expect(result.current).toBe(false);
  });

  it('ends at once on Next and starts again for the next right answer', () => {
    const { result, rerender } = renderCelebration();
    rerender({ isCorrect: true, id: 'a1' });
    rerender({ isCorrect: false, id: 'a2' });
    expect(result.current).toBe(false);
    rerender({ isCorrect: true, id: 'a2' });
    act(() => vi.advanceTimersByTime(CELEBRATION_MS - 100));
    expect(result.current).toBe(true);
  });
});
