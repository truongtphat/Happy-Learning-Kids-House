import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';

import { appRoutes } from '../../app/routes';

function renderLesson() {
  return render(
    <RouterProvider
      router={createMemoryRouter(appRoutes, { initialEntries: ['/lesson/lang-alpha-01'] })}
    />,
  );
}

describe('LessonScreen', () => {
  it('check is disabled until a choice is picked', async () => {
    renderLesson();
    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(screen.getByRole('button', { name: 'Check' })).toBeEnabled();
  });

  it('praises a correct answer', async () => {
    renderLesson();
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Great job!');
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Check' })).not.toBeInTheDocument();
  });

  it('kindly asks to retry a wrong answer', async () => {
    renderLesson();
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByRole('status')).toHaveTextContent("Almost! Let's try again.");
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
  });

  it('has exactly one primary action', () => {
    const { container } = renderLesson();
    expect(container.querySelectorAll('footer button')).toHaveLength(1);
  });
});
