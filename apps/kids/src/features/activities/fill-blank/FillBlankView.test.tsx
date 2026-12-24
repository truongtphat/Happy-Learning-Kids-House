import type { FillBlankActivity, FillBlankAnswer } from '@dreamylearn/lesson-schema';
import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CheckResult } from '../../lesson-player/template';
import { FillBlankView } from './FillBlankView';

const words = SAMPLE_ACTIVITIES['fill-blank'];
const number: FillBlankActivity = {
  ...words,
  input: 'number',
  image: undefined,
  text: '7 + 5 = {b1}',
  blanks: [{ id: 'b1', answer: '12' }],
  extra: undefined,
};
const changed = vi.fn();

type GameProps = { activity?: FillBlankActivity; start?: FillBlankAnswer; result?: CheckResult };

function Game({ activity = words, start = {}, result = 'none' }: GameProps) {
  const [answer, setAnswer] = useState(start);
  return (
    <FillBlankView
      activity={activity}
      answer={answer}
      onAnswerChange={(next) => {
        changed(next);
        setAnswer(next);
      }}
      result={result}
      contentLanguage="en"
      uiLanguage="en"
      assetUrl={(file) => file}
      playAudio={async () => false}
    />
  );
}

const button = (name: string) => screen.getByRole('button', { name });
const tile = (text: string) =>
  screen.getAllByRole('button', { name: text }).find((each) => each.dataset.itemId)!;
const blank = (id: string) => document.querySelector<HTMLElement>(`[data-target-id="${id}"]`)!;

afterEach(() => {
  changed.mockClear();
  vi.restoreAllMocks();
});

describe('FillBlankView with tiles', () => {
  it('puts a word into a blank with two taps, and the tile is used', async () => {
    render(<Game />);
    await userEvent.click(tile('bird'));
    expect(tile('bird')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(blank('b1'));
    expect(changed).toHaveBeenLastCalledWith({ b1: 'bird' });
    expect(tile('bird')).toBeDisabled();
  });

  it('takes a word back with a tap on its blank', async () => {
    render(<Game start={{ b1: 'lamp', b2: 'fish' }} />);
    await userEvent.click(blank('b1'));
    expect(changed).toHaveBeenLastCalledWith({ b2: 'fish' });
    expect(tile('lamp')).toBeEnabled();
  });

  it('replaces the word in a blank', async () => {
    render(<Game start={{ b1: 'lamp' }} />);
    await userEvent.click(tile('bird'));
    await userEvent.click(blank('b1'));
    expect(changed).toHaveBeenLastCalledWith({ b1: 'bird' });
    expect(tile('lamp')).toBeEnabled();
  });

  it('works with the keyboard', async () => {
    render(<Game />);
    tile('fish').focus();
    await userEvent.keyboard('{Enter}');
    blank('b2').focus();
    await userEvent.keyboard('{Enter}');
    expect(changed).toHaveBeenLastCalledWith({ b2: 'fish' });
  });

  it('drags a word into a blank', () => {
    HTMLElement.prototype.setPointerCapture ??= () => undefined;
    document.elementFromPoint ??= () => null;
    render(<Game />);
    vi.spyOn(document, 'elementFromPoint').mockReturnValue(blank('b2'));
    const fish = tile('fish');
    fireEvent.pointerDown(fish, { clientX: 0, clientY: 0, pointerId: 1 });
    fireEvent.pointerMove(fish, { clientX: 40, clientY: 80, pointerId: 1 });
    fireEvent.pointerUp(fish, { clientX: 40, clientY: 80, pointerId: 1 });
    expect(changed).toHaveBeenLastCalledWith({ b2: 'fish' });
  });

  it('uses up one of two equal tiles at a time', () => {
    const banana: FillBlankActivity = {
      ...words,
      input: 'letters',
      text: 'b{b1}n{b2}na',
      blanks: [
        { id: 'b1', answer: 'a' },
        { id: 'b2', answer: 'a' },
      ],
      extra: ['o'],
    };
    render(<Game activity={banana} start={{ b1: 'a' }} />);
    const letters = screen
      .getAllByRole('button', { name: 'a' })
      .filter((each) => each.dataset.itemId);
    expect(letters.map((each) => (each as HTMLButtonElement).disabled)).toEqual([true, false]);
  });

  it('reads the sentence with "Empty place", then with the word', () => {
    const { rerender } = render(<Game />);
    expect(screen.getAllByRole('button', { name: 'Empty place' })).toHaveLength(2);
    rerender(<Game key="filled" start={{ b1: 'bird' }} />);
    expect(blank('b1')).toHaveAccessibleName('bird');
    expect(blank('b1').closest('p')).toHaveTextContent('The bird can fly. The can swim.');
  });

  it('marks only the wrong word', () => {
    render(<Game start={{ b1: 'lamp', b2: 'fish' }} result="retry" />);
    expect(blank('b1')).toHaveAccessibleName('lamp. Try again');
    expect(blank('b2')).toHaveAccessibleName('fish');
  });

  it('locks everything after a right answer', () => {
    render(<Game start={{ b1: 'bird', b2: 'fish' }} result="correct" />);
    for (const each of screen.getAllByRole('button')) expect(each).toBeDisabled();
  });
});

describe('FillBlankView with the number pad', () => {
  it('writes a number with the pad and deletes its last digit', async () => {
    render(<Game activity={number} />);
    expect(screen.getByText('Empty place')).toBeInTheDocument();
    await userEvent.click(button('1'));
    await userEvent.click(button('2'));
    expect(changed).toHaveBeenLastCalledWith({ b1: '12' });
    await userEvent.click(button('Delete'));
    expect(changed).toHaveBeenLastCalledWith({ b1: '1' });
    await userEvent.click(button('Delete'));
    expect(changed).toHaveBeenLastCalledWith({});
  });

  it('takes the keys of a keyboard, up to three digits', async () => {
    render(<Game activity={number} />);
    await userEvent.keyboard('0451{Backspace}7x9');
    expect(changed).toHaveBeenLastCalledWith({ b1: '457' });
  });

  it('marks a wrong number', () => {
    render(<Game activity={number} start={{ b1: '13' }} result="retry" />);
    expect(screen.getByText(/Try again/)).toBeInTheDocument();
  });

  it('locks the pad and the keyboard after a right answer', async () => {
    render(<Game activity={number} start={{ b1: '12' }} result="correct" />);
    await userEvent.keyboard('5{Backspace}');
    expect(changed).not.toHaveBeenCalled();
    expect(button('1')).toBeDisabled();
  });
});
