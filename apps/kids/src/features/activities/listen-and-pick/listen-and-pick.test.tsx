import '../../../shared/i18n/i18n';

import type { ListenAndPickActivity } from '@dreamylearn/lesson-schema';
import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import i18n from '../../../shared/i18n/i18n';
import type { ActivityViewProps } from '../../lesson-player/template';
import { listenAndPickTemplate } from './listen-and-pick-template';
import { ListenAndPickView } from './ListenAndPickView';

const activity = SAMPLE_ACTIVITIES['listen-and-pick'] as ListenAndPickActivity;
const assetUrl = (file: string) => `/packs/x/${file}`;

function renderView(
  overrides: Partial<ActivityViewProps<ListenAndPickActivity, string | null>> = {},
) {
  const props: ActivityViewProps<ListenAndPickActivity, string | null> = {
    activity,
    answer: null,
    onAnswerChange: vi.fn(),
    result: 'none',
    contentLanguage: 'en',
    uiLanguage: 'en',
    assetUrl,
    playAudio: vi.fn(async () => true),
    ...overrides,
  };
  render(<ListenAndPickView {...props} />);
  return props;
}

describe('ListenAndPickView', () => {
  it('plays the target audio on start', () => {
    const props = renderView();
    expect(props.playAudio).toHaveBeenCalledTimes(1);
    expect(props.playAudio).toHaveBeenCalledWith(activity.targetAudio, 'en');
    expect(screen.queryByText('You hear: cat')).not.toBeInTheDocument();
  });

  it("shows the caption when audio can't play", async () => {
    renderView({ playAudio: vi.fn(async () => false) });
    expect(await screen.findByText('You hear: cat')).toBeInTheDocument();
  });

  it('listen plays again', async () => {
    const props = renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Listen' }));
    expect(props.playAudio).toHaveBeenCalledTimes(2);
  });

  it('no listen button without audio for the language', async () => {
    renderView({
      activity: { ...activity, targetAudio: {} },
      playAudio: vi.fn(async () => false),
    });
    expect(screen.queryByRole('button', { name: 'Listen' })).not.toBeInTheDocument();
    expect(await screen.findByText('You hear: cat')).toBeInTheDocument();
  });

  it('captions use the content language', async () => {
    await i18n.changeLanguage('vi');
    try {
      renderView({
        contentLanguage: 'vi',
        uiLanguage: 'vi',
        playAudio: vi.fn(async () => false),
      });
      expect(await screen.findByText('Con nghe: con mèo')).toBeInTheDocument();
    } finally {
      await i18n.changeLanguage('en');
    }
  });

  it('tapping a tile answers', async () => {
    const props = renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Cat' }));
    expect(props.onAnswerChange).toHaveBeenCalledWith('c2');
  });

  it('checks the answer', () => {
    expect(listenAndPickTemplate.isCorrect(activity, 'c2', 'en')).toBe(true);
    expect(listenAndPickTemplate.isCorrect(activity, 'c1', 'en')).toBe(false);
    expect(listenAndPickTemplate.isComplete(activity, null)).toBe(false);
  });
});
