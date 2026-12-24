import '../../shared/i18n/i18n';

import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { FeedbackFields } from './CommonActivityFields';

const tap = SAMPLE_ACTIVITIES['tap-choice'];

function renderHint(hint: { en: string; vi?: string }) {
  const onChange = vi.fn();
  render(<FeedbackFields activity={{ ...tap, hint }} readOnly={false} onChange={onChange} />);
  return onChange;
}

function empty(label: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value: '' } });
}

describe('FeedbackFields hint', () => {
  it('is removed once its last text is emptied', () => {
    const onChange = renderHint({ en: 'Look again' });
    empty('Hint (English)');
    expect(onChange).toHaveBeenCalledWith({ hint: undefined });
  });

  it('stays while one language has a text', () => {
    const onChange = renderHint({ en: 'Look again', vi: 'Nhìn lại nhé' });
    empty('Hint (English)');
    expect(onChange).toHaveBeenLastCalledWith({ hint: { en: '', vi: 'Nhìn lại nhé' } });
    empty('Hint (Vietnamese)');
    expect(onChange).toHaveBeenLastCalledWith({ hint: { en: 'Look again' } });
  });
});
