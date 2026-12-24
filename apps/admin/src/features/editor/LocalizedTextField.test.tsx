import '../../shared/i18n/i18n';

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LocalizedTextField } from './LocalizedTextField';

type Props = Parameters<typeof LocalizedTextField>[0];

function renderField(props: Partial<Props> = {}) {
  const onChange = vi.fn();
  render(
    <LocalizedTextField
      label="Prompt"
      value={{ en: 'cat', vi: 'mèo' }}
      readOnly={false}
      onChange={onChange}
      {...props}
    />,
  );
  return {
    onChange,
    english: screen.getByLabelText('Prompt (English)'),
    vietnamese: screen.getByLabelText('Prompt (Vietnamese)'),
  };
}

describe('LocalizedTextField', () => {
  it('has one input per language, English first', () => {
    const { english, vietnamese } = renderField({ field: 'prompt' });
    expect(screen.getAllByRole('textbox')).toEqual([english, vietnamese]);
    expect(english).toHaveValue('cat');
    expect(vietnamese).toHaveValue('mèo');
    expect(english).toHaveAttribute('data-field', 'prompt.en');
    expect(vietnamese).toHaveAttribute('data-field', 'prompt.vi');
    expect(english).not.toHaveAttribute('lang');
    expect(vietnamese).toHaveAttribute('lang', 'vi');
    expect(screen.queryByText('Vietnamese missing')).not.toBeInTheDocument();
  });

  it('warns about missing Vietnamese only', () => {
    const { english, vietnamese } = renderField({ value: { en: '' } });
    expect(screen.getAllByText('Vietnamese missing')).toHaveLength(1);
    expect(vietnamese).toHaveAccessibleDescription('Vietnamese missing');
    expect(english).not.toHaveAttribute('aria-describedby');
    expect(english).not.toHaveAttribute('data-field');
  });

  it('lets an optional text stay empty, but not half filled', () => {
    renderField({ optional: true, value: undefined });
    expect(screen.queryByText('Vietnamese missing')).not.toBeInTheDocument();
  });

  it('warns when an optional text has only English', () => {
    renderField({ optional: true, value: { en: 'cat' } });
    expect(screen.getByText('Vietnamese missing')).toBeInTheDocument();
  });

  it('leaves out an emptied Vietnamese text, and keeps an emptied English one', () => {
    const { onChange, english, vietnamese } = renderField();
    fireEvent.change(vietnamese, { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith({ en: 'cat' });
    expect(onChange.mock.lastCall?.[0]).not.toHaveProperty('vi');

    fireEvent.change(english, { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith({ en: '', vi: 'mèo' });
  });

  it('disables both inputs when read only', () => {
    const { english, vietnamese } = renderField({ readOnly: true });
    expect(english).toBeDisabled();
    expect(vietnamese).toBeDisabled();
  });
});
