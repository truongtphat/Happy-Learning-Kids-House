import { buildSceneDraft } from '@dreamylearn/lesson-schema/testing/scene';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../../shared/i18n/i18n';
import { ScenePreview } from './ScenePreview';
import type { ScenePreviewState } from './use-preview-scene';
import { PREVIEW_LAYOUT_MESSAGE } from './use-report-layout';

const ADMIN_ORIGIN = 'https://admin.example.test';
const studio = { postMessage: vi.fn() };
const resizeCallbacks = new Set<() => void>();
let cardHeight = 300;

class FakeResizeObserver {
  constructor(private readonly callback: () => void) {
    resizeCallbacks.add(callback);
  }
  observe() {}
  disconnect() {
    resizeCallbacks.delete(this.callback);
  }
}

const state = (change: Partial<ScenePreviewState> = {}): ScenePreviewState => ({
  status: 'scene',
  receivedAt: 1,
  scene: buildSceneDraft(),
  pictures: {},
  moment: 'thinking',
  momentAt: 1,
  ...change,
});

const cheer = () => document.querySelector('[data-cheer]');
const layouts = () =>
  studio.postMessage.mock.calls.filter(([message]) => message.type === PREVIEW_LAYOUT_MESSAGE);

async function renderScene(change?: Partial<ScenePreviewState>) {
  const view = render(<ScenePreview preview={state(change)} />);
  await screen.findByRole('heading', { name: 'How many flowers?', hidden: true });
  return (next: Partial<ScenePreviewState>) =>
    view.rerender(<ScenePreview preview={state(next)} />);
}

describe('ScenePreview', () => {
  beforeEach(async () => {
    vi.stubEnv('VITE_ADMIN_ORIGIN', ADMIN_ORIGIN);
    vi.spyOn(window, 'parent', 'get').mockReturnValue(studio as never);
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return new DOMRect(0, 0, 100, this.matches('[data-card-face]') ? cardHeight : 50);
    });
    cardHeight = 300;
    studio.postMessage.mockClear();
    localStorage.clear();
    await i18n.changeLanguage('en');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('tells the Studio where things are, and again only after a change', async () => {
    await renderScene();
    const part = { x: 0, y: 0, width: 100, height: 50 };
    // The heading is on the page a moment before the effect that measures.
    await vi.waitFor(() => expect(layouts()).not.toHaveLength(0));
    expect(layouts()).toEqual([
      [
        {
          type: PREVIEW_LAYOUT_MESSAGE,
          playArea: part,
          card: { ...part, height: 300 },
          nunu: part,
        },
        ADMIN_ORIGIN,
      ],
    ]);
    act(() => resizeCallbacks.forEach((callback) => callback()));
    expect(layouts()).toHaveLength(1);
    cardHeight = 200;
    act(() => resizeCallbacks.forEach((callback) => callback()));
    expect(layouts()).toHaveLength(2);
    expect(layouts()[1]![0].card.height).toBe(200);
  });

  it('shows each moment', async () => {
    const show = await renderScene();
    expect(screen.getByText('Check')).toBeInTheDocument();
    show({ moment: 'right', momentAt: 2 });
    expect(screen.getByText('Yes, four flowers!')).toBeInTheDocument();
    await vi.waitFor(() => expect(cheer()).not.toBeNull());
    show({ moment: 'wrong', momentAt: 3 });
    expect(screen.getByText('Count once more.')).toBeInTheDocument();
    expect(cheer()).toBeNull();
  });

  it('cheers once more for the same moment, and not when a friend is moved', async () => {
    const show = await renderScene({ moment: 'right', momentAt: 1 });
    await vi.waitFor(() => expect(cheer()).not.toBeNull());
    const first = cheer();
    show({ moment: 'right', momentAt: 1, receivedAt: 2 });
    expect(cheer()).toBe(first);
    show({ moment: 'right', momentAt: 3, receivedAt: 3 });
    await vi.waitFor(() => {
      expect(cheer()).not.toBeNull();
      expect(cheer()).not.toBe(first);
    });
  });

  it('moves a friend without starting the page again', async () => {
    const show = await renderScene();
    const friend = document.querySelector<HTMLElement>('[data-friend="f1"]')!;
    const [bird] = buildSceneDraft().friends;
    const moved = { ...bird!, place: { ...bird!.place, x: 50 } };
    show({ receivedAt: 2, scene: buildSceneDraft({ friends: [moved] }) });
    expect(document.querySelector('[data-friend="f1"]')).toBe(friend);
    expect(friend.style.getPropertyValue('--wide-x')).toBe('50%');
  });

  it('shows a scene that has no background yet, and cannot be tapped or saved', async () => {
    await renderScene({ scene: buildSceneDraft({ background: undefined, friends: [] }) });
    expect(document.querySelectorAll('img')).toHaveLength(1);
    expect(screen.getByText('Check').closest('[inert]')).not.toBeNull();
    expect(localStorage).toHaveLength(0);
  });
});
