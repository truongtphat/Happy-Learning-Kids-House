import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { IslandCard } from './IslandCard';

describe('IslandCard', () => {
  it('opens the island', async () => {
    const onOpen = vi.fn();
    render(<IslandCard name="Language" island="language" onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button', { name: 'Language' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('shows stars with an accessible name', () => {
    render(<IslandCard name="Language" island="language" stars={2} starsLabel="2 stars" />);
    expect(screen.getByRole('button', { name: 'Language, 2 stars' })).toBeInTheDocument();
  });

  it('coming soon is calm, not a button', () => {
    render(<IslandCard name="Science" island="science" comingSoon comingSoonLabel="Coming soon" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Coming soon')).toBeInTheDocument();
  });

  it('uses the island marker color', () => {
    render(<IslandCard name="Math" island="math" onOpen={() => undefined} />);
    expect(screen.getByRole('button', { name: 'Math' })).toHaveClass('border-l-island-math');
  });
});
