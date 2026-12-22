import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TopBar } from './TopBar';

describe('TopBar', () => {
  it('shows the title as the page heading', () => {
    render(<TopBar title="Math" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Math' })).toBeInTheDocument();
  });

  it('has one way back, before everything else', async () => {
    const onBack = vi.fn();
    render(
      <TopBar
        backLabel="Map"
        backIcon="map"
        onBack={onBack}
        end={<button type="button">Stickers</button>}
      />,
    );
    const [first] = screen.getAllByRole('button');
    expect(first).toHaveTextContent('Map');
    expect(first?.querySelector('[data-icon="map"]')).not.toBeNull();
    await userEvent.click(first!);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('hides the way back without a handler', () => {
    render(<TopBar backLabel="Back" />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
