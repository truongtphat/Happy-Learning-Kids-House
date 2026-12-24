import type { ShortAnswerActivity } from '@dreamylearn/lesson-schema';
import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CheckResult } from '../../lesson-player/template';
import { ShortAnswerView } from './ShortAnswerView';

const animal = SAMPLE_ACTIVITIES['short-answer'];
const ownWords: ShortAnswerActivity = {
  ...animal,
  accepted: undefined,
  sample: { en: 'I like to swim.' },
};
const submitted = vi.fn();

type GameProps = { activity?: ShortAnswerActivity; start?: string; result?: CheckResult };

function Game({ activity = animal, start = '', result = 'none' }: GameProps) {
  const [answer, setAnswer] = useState(start);
  return (
    <ShortAnswerView
      activity={activity}
      answer={answer}
      onAnswerChange={setAnswer}
      onSubmit={() => submitted(answer)}
      result={result}
      contentLanguage="en"
      uiLanguage="en"
      assetUrl={(file) => file}
      playAudio={async () => false}
    />
  );
}

const field = () => screen.getByRole('textbox');

afterEach(() => {
  submitted.mockClear();
  vi.unstubAllGlobals();
});

describe('ShortAnswerView', () => {
  it('checks with Enter, but not while a letter is still being built', async () => {
    render(<Game />);
    await userEvent.type(field(), 'goat');
    fireEvent.keyDown(field(), { key: 'Enter', isComposing: true });
    expect(submitted).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    expect(submitted).toHaveBeenCalledExactlyOnceWith('goat');
  });

  it('switches off what a keyboard would add, and ends at 40 letters', async () => {
    render(<Game />);
    expect(field()).toHaveAccessibleName('Your answer');
    expect(field()).toHaveAttribute('autocomplete', 'off');
    expect(field()).toHaveAttribute('autocorrect', 'off');
    expect(field()).toHaveAttribute('spellcheck', 'false');
    expect(field()).not.toHaveAttribute('name');
    await userEvent.type(field(), 'a'.repeat(45));
    expect(field()).toHaveValue('a'.repeat(40));
  });

  it('marks a wrong answer, which can be changed', () => {
    render(<Game start="cow" result="retry" />);
    expect(field()).toHaveAccessibleName('Your answer. Try again');
    expect(field()).toBeEnabled();
  });

  it('locks a right answer', () => {
    render(<Game start="goat" result="correct" />);
    expect(field()).toBeDisabled();
  });

  it('shows one possible answer after own words, not before', () => {
    const { rerender } = render(<Game activity={ownWords} start="Sleep" />);
    expect(screen.queryByText('I like to swim.')).toBeNull();
    rerender(<Game activity={ownWords} start="Sleep" result="correct" />);
    expect(screen.getByText('Here is one answer. Yours can be different.')).toBeInTheDocument();
    expect(screen.getByText('I like to swim.')).toBeInTheDocument();
  });

  it('gives the lesson the room above the keyboard, and gives it back', () => {
    const viewport = Object.assign(new EventTarget(), { height: window.innerHeight, scale: 1 });
    vi.stubGlobal('visualViewport', viewport);
    vi.stubGlobal('scrollTo', vi.fn());
    const page = document.documentElement;
    const { unmount } = render(<Game />);
    expect(page.dataset.keyboard).toBeUndefined();

    viewport.height = 400;
    viewport.dispatchEvent(new Event('resize'));
    expect(page.style.getPropertyValue('--visible-height')).toBe('400px');
    expect(page.dataset.keyboard).toBe('open');
    viewport.height = 200;
    viewport.dispatchEvent(new Event('resize'));
    expect(page.dataset.keyboard).toBe('tight');

    unmount();
    expect(page.style.getPropertyValue('--visible-height')).toBe('');
    expect(page.dataset.keyboard).toBeUndefined();
  });
});
