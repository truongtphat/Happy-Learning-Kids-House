import '../../../shared/i18n/i18n';

import type { SequenceActivity } from '@dreamylearn/lesson-schema';
import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { ActivityViewProps } from '../../lesson-player/template';
import { sequenceTemplate } from './sequence-template';
import { SequenceView } from './SequenceView';

const activity = SAMPLE_ACTIVITIES['sequence'] as SequenceActivity;
const assetUrl = (file: string) => `/packs/x/${file}`;

function renderView(overrides: Partial<ActivityViewProps<SequenceActivity, string[]>> = {}) {
  const props: ActivityViewProps<SequenceActivity, string[]> = {
    activity,
    answer: [],
    onAnswerChange: vi.fn(),
    result: 'none',
    contentLanguage: 'en',
    uiLanguage: 'en',
    assetUrl,
    playAudio: vi.fn(async () => false),
    ...overrides,
  };
  render(<SequenceView {...props} />);
  return props;
}

describe('SequenceView', () => {
  it('starts shuffled with empty slots', () => {
    renderView();
    const pool = screen.getAllByRole('button');
    expect(pool).toHaveLength(3);
    expect(pool.map((button) => button.textContent)).not.toEqual(['1', '2', '3']);
    expect(screen.getAllByText(/Place \d: Empty/)).toHaveLength(3);
  });

  it('tapping an item fills the next slot', async () => {
    const props = renderView();
    await userEvent.click(screen.getByRole('button', { name: '2' }));
    expect(props.onAnswerChange).toHaveBeenCalledWith(['i2']);
  });

  it('placed items keep their spot but are used', () => {
    renderView({ answer: ['i2'] });
    const pool = screen.getAllByRole('button', { name: /^[123]$/ });
    expect(pool.map((item) => [item.textContent, item.hasAttribute('disabled')])).toEqual(
      expect.arrayContaining([
        ['1', false],
        ['2', true],
        ['3', false],
      ]),
    );
    expect(screen.getByRole('button', { name: 'Take back 2' })).toBeInTheDocument();
  });

  it('taking an item back', async () => {
    const props = renderView({ answer: ['i2', 'i1'] });
    await userEvent.click(screen.getByRole('button', { name: 'Take back 2' }));
    expect(props.onAnswerChange).toHaveBeenCalledWith(['i1']);
  });

  it('marks only the wrong places', () => {
    renderView({ answer: ['i1', 'i3', 'i2'], result: 'retry' });
    expect(screen.getByRole('button', { name: 'Take back 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Take back 3. Try again' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Take back 2. Try again' })).toBeInTheDocument();
  });

  it('complete and correct', () => {
    const { isComplete, isCorrect } = sequenceTemplate;
    expect(isComplete(activity, ['i1', 'i2'])).toBe(false);
    expect(isCorrect(activity, ['i1', 'i2', 'i3'], 'en')).toBe(true);
    expect(isCorrect(activity, ['i2', 'i1', 'i3'], 'en')).toBe(false);
  });

  it('locked after a correct answer', () => {
    renderView({ answer: ['i1', 'i2', 'i3'], result: 'correct' });
    screen.getAllByRole('button').forEach((button) => expect(button).toBeDisabled());
  });
});
