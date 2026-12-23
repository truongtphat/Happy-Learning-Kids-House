import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import i18n from '../../../shared/i18n/i18n';
import { CompletionView } from './CompletionView';

describe('CompletionView', () => {
  it('celebrates the finished lesson', () => {
    render(
      <CompletionView backLabel="Back to the island" stars={3} maxStars={3} onBack={vi.fn()} />,
    );
    expect(screen.getByRole('heading', { name: 'You did it!' })).toBeInTheDocument();
    expect(screen.getByText('3 of 3 stars')).toBeInTheDocument();
  });

  it('goes back to the island', async () => {
    const onBack = vi.fn();
    render(
      <CompletionView backLabel="Back to the island" stars={3} maxStars={3} onBack={onBack} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Back to the island' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Next lesson' })).toBeNull();
  });

  it('opens the next lesson when there is one', async () => {
    const onNextLesson = vi.fn();
    render(
      <CompletionView
        backLabel="Back to the island"
        stars={3}
        maxStars={3}
        onBack={vi.fn()}
        onNextLesson={onNextLesson}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Next lesson' }));
    expect(onNextLesson).toHaveBeenCalledTimes(1);
  });

  it('shows no sticker when none was earned', () => {
    render(
      <CompletionView backLabel="Back to the island" stars={3} maxStars={3} onBack={vi.fn()} />,
    );
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('shows two new stickers together', () => {
    render(
      <CompletionView
        backLabel="Back to the island"
        stars={3}
        maxStars={3}
        newStickers={['first-lesson', 'three-stars']}
        onBack={vi.fn()}
      />,
    );
    expect(screen.getAllByText('New sticker!')).toHaveLength(1);
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'First lesson',
      'Three stars',
    ]);
  });

  it('speaks Vietnamese', async () => {
    await i18n.changeLanguage('vi');
    render(
      <CompletionView backLabel="Back to the island" stars={3} maxStars={3} onBack={vi.fn()} />,
    );
    expect(screen.getByRole('heading', { name: 'Con làm được rồi!' })).toBeInTheDocument();
    await i18n.changeLanguage('en');
  });
});
