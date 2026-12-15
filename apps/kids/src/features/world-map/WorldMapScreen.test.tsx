import '../../shared/i18n/i18n';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';

import { appRoutes } from '../../app/routes';

function renderAt(path: string) {
  return render(
    <RouterProvider router={createMemoryRouter(appRoutes, { initialEntries: [path] })} />,
  );
}

describe('WorldMapScreen', () => {
  it('shows all five islands', () => {
    renderAt('/map');
    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getByRole('button', { name: 'Language, 2 stars' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Math, 0 stars' })).toBeInTheDocument();
  });

  it('marks unplayable islands as coming soon', () => {
    renderAt('/map');
    expect(screen.getAllByText('Coming soon!')).toHaveLength(3);
  });

  it('opens an island', async () => {
    renderAt('/map');
    await userEvent.click(screen.getByRole('button', { name: 'Language, 2 stars' }));
    expect(await screen.findByRole('heading', { name: 'Language' })).toBeInTheDocument();
  });
});
