import '../../shared/i18n/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BreakReminder } from './BreakReminder';

const MINUTE_MS = 60 * 1000;

function setVisibility(value: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { value, configurable: true });
}

describe('BreakReminder', () => {
  beforeEach(() => {
    // Play time is counted per day, so the test must not run across midnight.
    vi.useFakeTimers({ now: new Date(2026, 11, 23, 12, 0) });
    localStorage.clear();
    setVisibility('visible');
  });

  afterEach(() => {
    vi.useRealTimers();
    setVisibility('visible');
  });

  it('stays hidden before 15 minutes', () => {
    render(<BreakReminder />);
    act(() => vi.advanceTimersByTime(14 * MINUTE_MS));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('asks for a break after 15 minutes', () => {
    render(<BreakReminder />);
    act(() => vi.advanceTimersByTime(15 * MINUTE_MS));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText("Let's rest our eyes!")).toBeTruthy();
  });

  it('continue appears after the pause', () => {
    render(<BreakReminder />);
    act(() => vi.advanceTimersByTime(15 * MINUTE_MS));
    expect(screen.queryByRole('button', { name: 'Keep playing' })).toBeNull();
    act(() => vi.advanceTimersByTime(20 * 1000));
    const continueButton = screen.getByRole('button', { name: 'Keep playing' });
    fireEvent.click(continueButton);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps Tab inside the break and gives the focus back after it', () => {
    render(
      <>
        <button type="button">Behind</button>
        <BreakReminder />
      </>,
    );
    const behind = screen.getByRole('button', { name: 'Behind' });
    behind.focus();
    act(() => vi.advanceTimersByTime(15 * MINUTE_MS));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveFocus();
    // fireEvent returns false when the browser's own move of the focus was stopped.
    expect(fireEvent.keyDown(dialog, { key: 'Tab' })).toBe(false);
    expect(dialog).toHaveFocus();

    act(() => vi.advanceTimersByTime(20 * 1000));
    const continueButton = screen.getByRole('button', { name: 'Keep playing' });
    // A tap next to the card takes the focus away; Tab brings it back into the break.
    act(() => continueButton.blur());
    expect(fireEvent.keyDown(document.body, { key: 'Tab' })).toBe(false);
    expect(continueButton).toHaveFocus();

    fireEvent.click(continueButton);
    expect(behind).toHaveFocus();
  });

  it('does not count hidden time', () => {
    setVisibility('hidden');
    render(<BreakReminder />);
    act(() => vi.advanceTimersByTime(20 * MINUTE_MS));
    expect(screen.queryByRole('dialog')).toBeNull();
    setVisibility('visible');
  });
});
