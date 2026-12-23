import '../../shared/i18n/i18n';

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';

import { App } from '../../app/App';
import { appRoutes } from '../../app/routes';

describe('WelcomeScreen', () => {
  it('starts the journey', async () => {
    render(<RouterProvider router={createMemoryRouter(appRoutes, { initialEntries: ['/'] })} />);
    await userEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(await screen.findByRole('heading', { name: 'Your world' })).toBeInTheDocument();
  });

  it('shows the text and Start before any picture', async () => {
    const { container } = render(<App />);
    expect(screen.getByRole('heading', { name: 'Hello, Explorer!' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();

    await waitFor(() => expect(container.querySelectorAll('img')).toHaveLength(2));
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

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
