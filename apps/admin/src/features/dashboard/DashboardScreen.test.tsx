import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';

import { DashboardScreen } from './DashboardScreen';

describe('DashboardScreen', () => {
  it('shows the studio title', () => {
    render(<DashboardScreen />);
    expect(screen.getByRole('heading', { name: 'DreamyLearn Studio' })).toBeInTheDocument();
  });

  it('shows the empty state', () => {
    render(<DashboardScreen />);
    expect(screen.getByText(/^No lessons yet/)).toBeInTheDocument();
  });
});
