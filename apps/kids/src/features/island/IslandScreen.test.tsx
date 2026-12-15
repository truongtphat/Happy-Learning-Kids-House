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

describe('IslandScreen', () => {
  it('lists the island levels', () => {
    renderAt('/island/language');
    const levels = screen.getByRole('list');
    expect(within(levels).getAllByRole('listitem')).toHaveLength(3);
  });

  it('plays the first unfinished level', async () => {
    renderAt('/island/language');
    await userEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(await screen.findByText('Which one is the letter A?')).toBeVisible();
  });

  it('unknown islands are not a dead end', async () => {
    renderAt('/island/nope');
    await userEvent.click(screen.getByRole('button', { name: 'Back to the map' }));
    expect(await screen.findByRole('heading', { name: 'Your world' })).toBeInTheDocument();
  });
});
