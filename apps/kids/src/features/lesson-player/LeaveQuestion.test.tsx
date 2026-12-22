import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { LeaveQuestion } from './LeaveQuestion';

function ask() {
  const actions = { onStay: vi.fn(), onLeave: vi.fn() };
  render(<LeaveQuestion {...actions} />);
  return {
    ...actions,
    stay: screen.getByRole('button', { name: 'Keep playing' }),
    leave: screen.getByRole('button', { name: 'Leave' }),
  };
}

describe('LeaveQuestion', () => {
  it('starts on Keep playing', () => {
    const { stay } = ask();
    expect(screen.getByRole('dialog', { name: 'Leave the lesson?' })).toBeInTheDocument();
    expect(stay).toHaveFocus();
  });

  it('keeps the focus inside', async () => {
    const { stay, leave } = ask();
    await userEvent.tab();
    expect(leave).toHaveFocus();
    await userEvent.tab();
    expect(stay).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(leave).toHaveFocus();
  });

  it('Escape keeps playing', async () => {
    const { onStay, onLeave } = ask();
    await userEvent.keyboard('{Escape}');
    expect(onStay).toHaveBeenCalledTimes(1);
    expect(onLeave).not.toHaveBeenCalled();
  });

  it('leaves only when asked to', async () => {
    const { onLeave, leave } = ask();
    await userEvent.click(leave);
    expect(onLeave).toHaveBeenCalledTimes(1);
  });
});
