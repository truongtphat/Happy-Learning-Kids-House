import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TopBar } from './TopBar';

describe('TopBar', () => {
  it('shows the title as the page heading', () => {
    render(<TopBar title="Math" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Math' })).toBeInTheDocument();
  });

  it('calls onHome and onBack', async () => {
    const onHome = vi.fn();
    const onBack = vi.fn();
    render(<TopBar homeLabel="Home" onHome={onHome} backLabel="Back" onBack={onBack} />);
    await userEvent.click(screen.getByRole('button', { name: 'Home' }));
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onHome).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('hides buttons without handlers', () => {
    render(<TopBar homeLabel="Home" onHome={() => undefined} backLabel="Back" />);
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();
  });

  it('puts Back before Home', () => {
    render(
      <TopBar
        homeLabel="Home"
        onHome={() => undefined}
        backLabel="Back"
        onBack={() => undefined}
      />,
    );
    expect(screen.getAllByRole('button')[0]).toHaveTextContent('Back');
  });
});
