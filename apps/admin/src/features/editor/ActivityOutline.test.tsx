import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import i18n from '../../shared/i18n/i18n';
import { ActivityOutline } from './ActivityOutline';

const tap = SAMPLE_ACTIVITIES['tap-choice'];

function renderOutline(prompt: { en: string; vi?: string }) {
  render(
    <ActivityOutline
      activities={[{ ...tap, prompt }]}
      checks={[]}
      section="details"
      readOnly
      onSelect={vi.fn()}
      onAdd={vi.fn()}
    />,
  );
}

describe('ActivityOutline', () => {
  it('shows the question in English', () => {
    renderOutline({ en: 'Which one?', vi: 'Con nào?' });
    expect(screen.getByText('Which one?')).toBeInTheDocument();
  });

  it('shows the question in Vietnamese', async () => {
    await i18n.changeLanguage('vi');
    renderOutline({ en: 'Which one?', vi: 'Con nào?' });
    expect(screen.getByText('Con nào?')).toBeInTheDocument();
  });

  it.each([[{ en: 'Which one?' }], [{ en: 'Which one?', vi: '' }]])(
    'shows English while the Vietnamese is missing or empty',
    async (prompt) => {
      await i18n.changeLanguage('vi');
      renderOutline(prompt);
      expect(screen.getByText('Which one?')).toBeInTheDocument();
    },
  );

  it('numbers a question without any text', () => {
    renderOutline({ en: '' });
    expect(screen.getByText('Activity 1')).toBeInTheDocument();
  });
});
