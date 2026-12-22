import '../../../shared/i18n/i18n';

import type { Choice } from '@dreamylearn/lesson-schema';
import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ChoiceGrid, type ChoiceGridProps } from './ChoiceGrid';
import { gridColumns } from './grid-columns';

const choices = (SAMPLE_ACTIVITIES['tap-choice'] as { choices: Choice[] }).choices;
const assetUrl = (file: string) => `/packs/x/${file}`;
const stateLabels = { correct: 'Correct', retry: 'Try again' };

function renderGrid(overrides: Partial<ChoiceGridProps> = {}) {
  const props: ChoiceGridProps = {
    choices,
    selectedId: null,
    result: 'none',
    onSelect: vi.fn(),
    language: 'en',
    assetUrl,
    stateLabels,
    ...overrides,
  };
  render(<ChoiceGrid {...props} />);
  return props;
}

describe('gridColumns', () => {
  const texts = (...labels: string[]) => labels.map((label) => ({ id: label, label }));

  it('keeps two, three and four short answers in one row', () => {
    expect(gridColumns(texts('1', '2'), 'en')).toBe('grid-cols-2');
    expect(gridColumns(texts('1', '2', '3'), 'en')).toBe('grid-cols-3');
    expect(gridColumns(texts('1', '2', '3', '4'), 'en')).toBe('grid-cols-4');
  });

  it('gives four pictures or long words two rows on a phone', () => {
    const pictures = texts('a', 'b', 'c', 'd').map((choice) => ({ ...choice, symbol: '🐱' }));
    expect(gridColumns(pictures, 'en')).toMatch(/^grid-cols-2 /);
    expect(gridColumns(texts('grandmother', 'b', 'c', 'd'), 'en')).toMatch(/^grid-cols-2 /);
  });
});

describe('ChoiceGrid', () => {
  it('selects a choice', async () => {
    const props = renderGrid();
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    expect(props.onSelect).toHaveBeenCalledWith('c2');
  });

  it('shows the check result on the selected tile', () => {
    renderGrid({ selectedId: 'c2', result: 'correct' });
    expect(screen.getByRole('button', { name: /^B/ })).toHaveTextContent('Correct');
    screen.getAllByRole('button').forEach((button) => expect(button).toBeDisabled());
  });

  it('marks a retry kindly', () => {
    renderGrid({ selectedId: 'c1', result: 'retry' });
    const retried = screen.getByRole('button', { name: /^A/ });
    expect(retried.querySelector('[data-icon="again"]')).not.toBeNull();
    expect(retried).toHaveTextContent('Try again');
    screen.getAllByRole('button').forEach((button) => expect(button).toBeEnabled());
  });

  it('shows all answers in the same text size', () => {
    renderGrid({
      choices: [
        { id: 'c1', label: 'miệng' },
        { id: 'c2', label: 'mắt' },
      ],
    });
    const [longWord, shortWord] = screen.getAllByRole('button');
    expect(shortWord?.className).toBe(longWord?.className);
  });

  it('picture-only choices keep a name', () => {
    renderGrid({
      choices: [{ id: 'c9', label: 'cat', symbol: '🐱', hideLabel: true }],
    });
    expect(screen.getByRole('button', { name: /cat/ })).toBeInTheDocument();
  });
});
