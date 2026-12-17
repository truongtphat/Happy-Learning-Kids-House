import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ParentGate } from './ParentGate';

describe('ParentGate', () => {
  it('wrongAnswerShowsAFreshQuestion', async () => {
    const values = [0, 0, 0.99, 0.99];
    const random = () => values.shift() ?? 0;
    render(<ParentGate onPass={vi.fn()} onCancel={vi.fn()} random={random} />);
    const user = userEvent.setup();

    expect(screen.getByText('What is 6 × 6?')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox'), '1');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(screen.getByRole('alert')).toHaveTextContent('That is not it. Try again.');
    expect(screen.getByText('What is 9 × 9?')).toBeInTheDocument();
  });

  it('rightAnswerContinues', async () => {
    const onPass = vi.fn();
    render(<ParentGate onPass={onPass} onCancel={vi.fn()} random={() => 0} />);
    const user = userEvent.setup();
    await user.type(screen.getByRole('textbox'), '36');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onPass).toHaveBeenCalledTimes(1);
  });
});
