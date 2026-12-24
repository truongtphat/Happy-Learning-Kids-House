import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ChoiceTile } from './ChoiceTile';

describe('ChoiceTile', () => {
  it('calls onSelect when tapped', async () => {
    const onSelect = vi.fn();
    render(<ChoiceTile label="5" onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: '5' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('marks the selected tile as pressed', () => {
    render(<ChoiceTile label="5" state="selected" />);
    expect(screen.getByRole('button', { name: '5' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('has a choice-sized target', () => {
    render(<ChoiceTile label="5" />);
    const button = screen.getByRole('button', { name: '5' });
    expect(button).toHaveClass('min-h-24');
    expect(button).toHaveClass('min-w-24');
  });

  it('announces correct and retry states in text', () => {
    const { unmount } = render(<ChoiceTile label="5" state="correct" stateLabel="Correct" />);
    expect(screen.getByText('Correct')).toBeInTheDocument();
    unmount();

    render(<ChoiceTile label="6" state="retry" />);
    expect(
      screen.getByRole('button', { name: '6' }).querySelector('[data-icon="again"]'),
    ).not.toBeNull();
  });

  it('a hidden label is still the accessible name', () => {
    render(<ChoiceTile label="Cat" labelHidden icon="🐱" />);
    expect(screen.getByRole('button', { name: 'Cat' })).toBeInTheDocument();
    expect(screen.getByText('Cat')).toHaveClass('sr-only');
  });

  it('stays chosen while it is marked, when several can be chosen', () => {
    const { rerender } = render(<ChoiceTile label="Dog" ticked={false} />);
    expect(screen.getByRole('button', { name: 'Dog' })).toHaveAttribute('aria-pressed', 'false');
    rerender(<ChoiceTile label="Dog" ticked state="retry" stateLabel="Try again" />);
    expect(screen.getByRole('button', { name: /Dog/ })).toHaveAttribute('aria-pressed', 'true');
  });
});
