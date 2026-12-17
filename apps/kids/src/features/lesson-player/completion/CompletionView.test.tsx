import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import i18n from '../../../shared/i18n/i18n';
import { CompletionAction, CompletionView } from './CompletionView';

describe('CompletionView', () => {
  it('celebrates the finished lesson', () => {
    render(<CompletionView stars={3} maxStars={3} />);
    expect(screen.getByRole('heading', { name: 'You did it!' })).toBeInTheDocument();
    expect(screen.getByText('3 of 3 stars')).toBeInTheDocument();
  });

  it('the action goes back to the island', async () => {
    const onContinue = vi.fn();
    render(<CompletionAction onContinue={onContinue} />);
    await userEvent.click(screen.getByRole('button', { name: 'Back to the island' }));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('speaks Vietnamese', async () => {
    await i18n.changeLanguage('vi');
    render(<CompletionView stars={3} maxStars={3} />);
    expect(screen.getByRole('heading', { name: 'Con làm được rồi!' })).toBeInTheDocument();
    await i18n.changeLanguage('en');
  });
});
