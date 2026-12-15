import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { App } from '../../app/App';

describe('WelcomeScreen', () => {
  it('shows the English welcome by default', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Hello, Explorer!' })).toBeInTheDocument();
  });

  it('switches to Vietnamese', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: 'Tiếng Việt' }));
    expect(
      await screen.findByRole('heading', { name: 'Xin chào, nhà thám hiểm!' }),
    ).toBeInTheDocument();
  });

  it('remembers the chosen language', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: 'Tiếng Việt' }));
    await screen.findByRole('heading', { name: 'Xin chào, nhà thám hiểm!' });
    expect(localStorage['dreamylearn.language']).toBe('vi');
  });
});
