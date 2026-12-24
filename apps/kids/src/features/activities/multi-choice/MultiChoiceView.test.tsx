import type { MultiChoiceAnswer } from '@dreamylearn/lesson-schema';
import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import type { CheckResult } from '../../lesson-player/template';
import { MultiChoiceView } from './MultiChoiceView';

function Game({
  start = [],
  result = 'none',
}: {
  start?: MultiChoiceAnswer;
  result?: CheckResult;
}) {
  const [answer, setAnswer] = useState(start);
  return (
    <MultiChoiceView
      activity={SAMPLE_ACTIVITIES['multi-choice']}
      answer={answer}
      onAnswerChange={setAnswer}
      result={result}
      contentLanguage="en"
      uiLanguage="en"
      assetUrl={(file) => file}
      playAudio={async () => false}
    />
  );
}

const tile = (name: RegExp) => screen.getByRole('button', { name });

describe('MultiChoiceView', () => {
  it('chooses several and takes one back', async () => {
    render(<Game />);
    await userEvent.click(tile(/apple/));
    await userEvent.click(tile(/banana/));
    expect(tile(/apple/)).toHaveAttribute('aria-pressed', 'true');
    expect(tile(/banana/)).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(tile(/apple/));
    expect(tile(/apple/)).toHaveAttribute('aria-pressed', 'false');
    expect(tile(/banana/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('works with the keyboard', async () => {
    render(<Game />);
    await userEvent.tab();
    await userEvent.keyboard(' ');
    expect(tile(/apple/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('marks only the wrong ones and keeps the choice', () => {
    render(<Game start={['c1', 'c2']} result="retry" />);
    expect(tile(/bread/)).toHaveTextContent('Try again');
    expect(tile(/apple/)).not.toHaveTextContent('Try again');
    expect(tile(/bread/)).toHaveAttribute('aria-pressed', 'true');
    expect(tile(/bread/)).toBeEnabled();
  });

  it('locks everything after a right answer', () => {
    render(<Game start={['c1', 'c3', 'c5']} result="correct" />);
    for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
    expect(tile(/apple/)).toHaveTextContent('Correct');
    expect(tile(/egg/)).not.toHaveTextContent('Correct');
  });
});
