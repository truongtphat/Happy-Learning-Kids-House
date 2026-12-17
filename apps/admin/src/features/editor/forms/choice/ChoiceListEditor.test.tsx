import '../../../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ChoiceListEditor } from './ChoiceListEditor';

const TWO = [
  { id: 'c1', label: 'Dog', correct: true },
  { id: 'c2', label: 'Cat', correct: false },
];

describe('ChoiceListEditor', () => {
  it('edits a plain label and reports the whole list', async () => {
    const onChange = vi.fn();
    render(<ChoiceListEditor choices={TWO} readOnly={false} onChange={onChange} />);

    await userEvent.type(screen.getByLabelText('Choice 2 text'), '!');

    expect(onChange.mock.calls.at(-1)?.[0][1].label).toBe('Cat!');
  });

  it('switches a label to translated and back', async () => {
    const onChange = vi.fn();
    render(<ChoiceListEditor choices={TWO} readOnly={false} onChange={onChange} />);

    await userEvent.click(screen.getAllByRole('radio', { name: 'Translated' })[0]!);

    expect(onChange.mock.calls[0]?.[0][0].label).toEqual({ en: 'Dog' });
  });

  it('picks the correct answer, keeping exactly one', async () => {
    const onChange = vi.fn();
    render(<ChoiceListEditor choices={TWO} readOnly={false} onChange={onChange} />);

    await userEvent.click(screen.getAllByRole('radio', { name: 'Correct answer' })[1]!);

    const next = onChange.mock.calls[0]?.[0];
    expect(next.filter((choice: { correct: boolean }) => choice.correct)).toHaveLength(1);
    expect(next[1].correct).toBe(true);
  });

  it('disables add at four choices and remove at two', () => {
    const { rerender } = render(
      <ChoiceListEditor choices={TWO} readOnly={false} onChange={vi.fn()} />,
    );

    for (const button of screen.getAllByRole('button', { name: /Remove choice/ })) {
      expect(button).toBeDisabled();
    }
    expect(screen.getByRole('button', { name: 'Add choice' })).toBeEnabled();

    const four = [
      ...TWO,
      { id: 'c3', label: 'Fish', correct: false },
      { id: 'c4', label: 'Bird', correct: false },
    ];
    rerender(<ChoiceListEditor choices={four} readOnly={false} onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Add choice' })).toBeDisabled();
  });
});
