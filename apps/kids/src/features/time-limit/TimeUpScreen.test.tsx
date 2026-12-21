import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';

import { TimeUpScreen } from './TimeUpScreen';

describe('TimeUpScreen', () => {
  it('showsTitleAndHomeButton', () => {
    const router = createMemoryRouter([{ path: '/time-up', element: <TimeUpScreen /> }], {
      initialEntries: ['/time-up'],
    });
    render(<RouterProvider router={router} />);
    expect(screen.getByRole('heading', { name: 'See you tomorrow!' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();
  });
});
