import type { SortGroupsAnswer } from '@dreamylearn/lesson-schema';
import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CheckResult } from '../../lesson-player/template';
import { SortGroupsView } from './SortGroupsView';

const changed = vi.fn();

function Game({ start = {}, result = 'none' }: { start?: SortGroupsAnswer; result?: CheckResult }) {
  const [answer, setAnswer] = useState(start);
  return (
    <SortGroupsView
      activity={SAMPLE_ACTIVITIES['sort-groups']}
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

describe('SortGroupsView', () => {
  afterEach(() => {
    changed.mockClear();
    vi.restoreAllMocks();
  });

  it('puts an item into a group with two taps', async () => {
    render(<Game />);
    await userEvent.click(button('cat'));
    expect(button('cat')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(button('Animals'));
    expect(changed).toHaveBeenLastCalledWith({ i1: 'g1' });
    expect(button('cat, in Animals')).toHaveAttribute('aria-pressed', 'false');
  });

  it('works with the keyboard', async () => {
    render(<Game />);
    button('cat').focus();
    await userEvent.keyboard('{Enter}');
    button('Food').focus();
    await userEvent.keyboard('{Enter}');
    expect(changed).toHaveBeenLastCalledWith({ i1: 'g2' });
  });

  it('moves an item from one group to the other', async () => {
    render(<Game start={{ i1: 'g2', i2: 'g2' }} />);
    await userEvent.click(button('cat, in Food'));
    await userEvent.click(button('Animals'));
    expect(changed).toHaveBeenCalledTimes(1);
    expect(changed).toHaveBeenLastCalledWith({ i1: 'g1', i2: 'g2' });
  });

  it('puts the held item into the group when a tap hits an item in it', async () => {
    render(<Game start={{ i1: 'g1' }} />);
    await userEvent.click(button('bread'));
    await userEvent.click(button('cat, in Animals'));
    expect(changed).toHaveBeenCalledTimes(1);
    expect(changed).toHaveBeenLastCalledWith({ i1: 'g1', i2: 'g1' });
  });

  it('lets go of an item that is tapped again', async () => {
    render(<Game start={{ i1: 'g1' }} />);
    await userEvent.click(button('cat, in Animals'));
    await userEvent.click(button('cat, in Animals'));
    expect(button('cat, in Animals')).toHaveAttribute('aria-pressed', 'false');
    expect(changed).not.toHaveBeenCalled();
  });

  it('drags an item into a group', () => {
    HTMLElement.prototype.setPointerCapture ??= () => undefined;
    document.elementFromPoint ??= () => null;
    render(<Game />);
    vi.spyOn(document, 'elementFromPoint').mockReturnValue(button('Food'));
    const bread = button('bread');
    fireEvent.pointerDown(bread, { clientX: 0, clientY: 0, pointerId: 1 });
    fireEvent.pointerMove(bread, { clientX: 40, clientY: 80, pointerId: 1 });
    fireEvent.pointerUp(bread, { clientX: 40, clientY: 80, pointerId: 1 });
    expect(changed).toHaveBeenLastCalledWith({ i2: 'g2' });
  });

  it('marks only the wrong ones', () => {
    render(<Game start={{ i1: 'g2', i2: 'g2', i3: 'g2', i4: 'g1' }} result="retry" />);
    expect(button('cat, in Food. Try again')).toBeEnabled();
    expect(screen.getAllByRole('button', { name: /Try again/ })).toHaveLength(1);
  });

  it('locks everything after a right answer', () => {
    render(<Game start={{ i1: 'g1', i2: 'g2', i3: 'g2', i4: 'g1' }} result="correct" />);
    for (const each of screen.getAllByRole('button')) expect(each).toBeDisabled();
  });
});
