import '../../../../shared/i18n/i18n';

import type { SceneDraft } from '@dreamylearn/lesson-schema';
import { buildSceneDraft } from '@dreamylearn/lesson-schema/testing/scene';
import { fireEvent, render, screen } from '@testing-library/react';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MediaAsset } from '../../../media/media-api';
import { useSceneFrame } from '../canvas/use-scene-frame';
import { PublishDialog } from './PublishDialog';

vi.mock('../canvas/use-scene-frame');

const layoutFor = (width: number, isWide: boolean) => ({
  playArea: { x: 0, y: 0, width, height: 700 },
  card: isWide
    ? { x: width * 0.39, y: 0, width: width * 0.54, height: 650 }
    : { x: 10, y: 0, width: width - 20, height: 250 },
  nunu: { x: isWide ? width * 0.09 : 16, y: 400, width: 130, height: 200 },
});
const publish = vi.fn();
const onPublished = vi.fn();
const onShow = vi.fn();
const tryAgain = vi.fn();
const asset = (file: string) =>
  ({ id: file, r2Key: `media/image/${file}`, name: file, bytes: 1024 }) as MediaAsset;
const button = () => screen.getByRole('button', { name: 'Publish' });

function dialog(scene: SceneDraft) {
  return (
    <PublishDialog
      kidsOrigin="https://kids.example.test"
      scene={scene}
      name={{ en: 'Forest', vi: 'Rừng' }}
      usedBy={[{ kind: 'island', id: 'i', name: { en: 'Language', vi: 'Ngôn ngữ' } }]}
      pictures={[asset('background.webp'), asset('bird.webp')]}
      pictureName={() => 'Bird'}
      loadPictures={vi.fn()}
      publish={publish}
      onPublished={onPublished}
      onShow={onShow}
      onClose={vi.fn()}
    />
  );
}

/** Reports the layout of each screen in turn, as the kids app does. */
async function open(scene = buildSceneDraft()) {
  const { rerender } = render(dialog(scene));
  for (const [width, isWide] of [
    [1366, true],
    [820, false],
    [390, false],
  ] as const) {
    frame.layout = layoutFor(width, isWide);
    rerender(dialog(scene));
    await act(() => vi.advanceTimersByTimeAsync(500));
  }
}

const frame: ReturnType<typeof useSceneFrame> = {
  isReady: true,
  hasFailed: false,
  layout: undefined,
  play: vi.fn(),
  tryAgain,
  attempt: 0,
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  Object.assign(frame, { hasFailed: false, layout: undefined });
  vi.mocked(useSceneFrame).mockImplementation(() => ({ ...frame }));
});
afterEach(() => {
  vi.useRealTimers();
});

describe('PublishDialog', () => {
  it('looks at every screen first, then publishes', async () => {
    publish.mockResolvedValue({ ok: true, data: {} });
    render(dialog(buildSceneDraft()));
    expect(screen.getByText('Looking at every screen…')).toBeInTheDocument();
    expect(button()).toBeDisabled();
    expect(screen.getByText('Used on: Language')).toBeInTheDocument();
  });

  it('publishes a good scene', async () => {
    publish.mockResolvedValue({ ok: true, data: {} });
    await open();
    expect(screen.getByText('Everything looks right.')).toBeInTheDocument();
    fireEvent.click(button());
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(onPublished).toHaveBeenCalledOnce();
  });

  it('is stopped by an error, which leads to the friend and the screen', async () => {
    const [bird] = buildSceneDraft().friends;
    await open(
      buildSceneDraft({ friends: [{ ...bird!, place: { x: 105, bottom: 5, width: 8 } }] }),
    );
    expect(button()).toBeDisabled();
    fireEvent.click(
      screen.getByRole('button', { name: /Bird is outside the picture on Computer/ }),
    );
    expect(onShow).toHaveBeenCalledWith(expect.objectContaining({ friendId: 'f1', size: 'wide' }));
  });

  it('is not stopped by a warning', async () => {
    await open(buildSceneDraft({ friends: [], cheer: { kind: 'none' } }));
    expect(screen.getByText(/Nothing moves after a right answer/)).toBeInTheDocument();
    expect(button()).toBeEnabled();
  });

  it.each([
    ['scenes.changedElsewhere', 'changed in another window'],
    ['errors.offline', 'No connection'],
  ])('shows why it failed: %s', async (errorKey, text) => {
    publish.mockResolvedValue({ ok: false, errorKey });
    await open();
    fireEvent.click(button());
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(screen.getByRole('alert')).toHaveTextContent(text);
    expect(onPublished).not.toHaveBeenCalled();
  });

  it('can try again when the kids app does not answer', () => {
    frame.hasFailed = true;
    render(dialog(buildSceneDraft()));
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(tryAgain).toHaveBeenCalled();
    expect(button()).toBeDisabled();
  });
});
