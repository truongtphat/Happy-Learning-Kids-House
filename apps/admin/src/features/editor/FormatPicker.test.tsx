import '../../shared/i18n/i18n';

import { ACTIVITY_TYPES } from '@dreamylearn/lesson-schema';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import en from '../../locales/en.json';
import vietnamese from '../../locales/vi.json';
import { FORMATS_IN_ORDER } from './format-pictures';
import { FormatPicker } from './FormatPicker';

function renderPicker() {
  const onPick = vi.fn();
  const onClose = vi.fn();
  render(<FormatPicker onPick={onPick} onClose={onClose} />);
  return { onPick, onClose };
}

describe('FormatPicker', () => {
  it('offers every format once, named and explained in both languages', () => {
    expect([...FORMATS_IN_ORDER].sort()).toEqual([...ACTIVITY_TYPES].sort());
    for (const { editor } of [en, vietnamese]) {
      expect(Object.keys(editor.activityTypes)).toEqual(expect.arrayContaining(FORMATS_IN_ORDER));
      expect(Object.keys(editor.formats.about)).toEqual(expect.arrayContaining(FORMATS_IN_ORDER));
    }
  });

  it('shows them in the planned order, with a picture and a sentence', () => {
    renderPicker();
    const buttons = within(screen.getByRole('list')).getAllByRole('button');
    expect(buttons.map((button) => button.querySelector('.font-bold')?.textContent)).toEqual([
      'Single choice',
      'Multiple choice',
      'Matching',
      'Put in order',
      'Sort into groups',
      'Fill in the blank',
      'Short answer',
      'Listen and choose',
      'Count',
    ]);
    for (const button of buttons) expect(button.querySelector('svg')).not.toBeNull();
    expect(screen.getByRole('button', { name: /^Fill in the blank/ })).toHaveAccessibleName(
      'Fill in the blank Put words, letters or a number into a sentence.',
    );
  });

  it('works with the keyboard alone', async () => {
    const { onPick, onClose } = renderPicker();
    expect(screen.getByRole('button', { name: /^Single choice/ })).toHaveFocus();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(onPick).toHaveBeenCalledExactlyOnceWith('multi-choice');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes without a choice', async () => {
    const { onPick, onClose } = renderPicker();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(onPick).not.toHaveBeenCalled();
  });
});
