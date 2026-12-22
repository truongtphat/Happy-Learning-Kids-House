import '../../../shared/i18n/i18n';

import type { Choice } from '@dreamylearn/lesson-schema';
import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ChoiceGrid, type ChoiceGridProps } from './ChoiceGrid';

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

  it('picture-only choices keep a name', () => {
    renderGrid({
      choices: [{ id: 'c9', label: 'cat', symbol: '🐱', hideLabel: true }],
    });
    expect(screen.getByRole('button', { name: /cat/ })).toBeInTheDocument();
  });
});
