import '../../../shared/i18n/i18n';

import type { ChoiceAnswer, TapChoiceActivity } from '@dreamylearn/lesson-schema';
import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { ActivityViewProps } from '../../lesson-player/template';
import { tapChoiceTemplate } from './tap-choice-template';
import { TapChoiceView } from './TapChoiceView';

const activity = SAMPLE_ACTIVITIES['tap-choice'] as TapChoiceActivity;

function renderView(props: Partial<ActivityViewProps<TapChoiceActivity, ChoiceAnswer>> = {}) {
  const onAnswerChange = vi.fn();
  render(
    <TapChoiceView
      activity={activity}
      answer={null}
      onAnswerChange={onAnswerChange}
      result="none"
      contentLanguage="en"
      uiLanguage="en"
      assetUrl={(file) => file}
      playAudio={async () => false}
      {...props}
    />,
  );
  return { onAnswerChange };
}

describe('tapChoiceTemplate', () => {
  it('starts with no answer', () => {
    expect(tapChoiceTemplate.emptyAnswer(activity)).toBeNull();
    expect(tapChoiceTemplate.isComplete(activity, null)).toBe(false);
  });

  it('checks the answer', () => {
    expect(tapChoiceTemplate.isCorrect(activity, 'c2', 'en')).toBe(true);
    expect(tapChoiceTemplate.isCorrect(activity, 'c1', 'en')).toBe(false);
  });
});

describe('TapChoiceView', () => {
  it('tapping a tile answers', async () => {
    const { onAnswerChange } = renderView();
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    expect(onAnswerChange).toHaveBeenCalledWith('c2');
  });

  it('shows the selected tile', () => {
    renderView({ answer: 'c1' });
    expect(screen.getByRole('button', { name: 'A' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('locks the tiles after a correct answer', () => {
    renderView({ answer: 'c2', result: 'correct' });
    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeDisabled();
    }
  });
});
